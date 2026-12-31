import { createHash } from "node:crypto";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import {
  dayCount,
  stop as stopSchema,
  stopInput,
  stopPatch,
  trip as tripSchema,
  tripDetail,
  tripInput,
} from "@tripmate/shared";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import Fastify, { type FastifyError, type FastifyServerOptions } from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { z } from "zod";
import type { Auth, Identity } from "./auth";
import type { Db } from "./db/client";
import { stops, trips, users } from "./db/schema";

declare module "fastify" {
  interface FastifyRequest {
    user: Identity;
  }
}

class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

const tripParams = z.object({ tripId: z.uuid() });
const stopParams = tripParams.extend({ stopId: z.uuid() });

const toTrip = (t: typeof trips.$inferSelect) => ({
  id: t.id,
  place: t.place,
  startDate: t.startDate,
  endDate: t.endDate,
  cover: t.cover,
});
const toStop = (s: typeof stops.$inferSelect) => ({
  id: s.id,
  name: s.name,
  day: s.day,
  time: s.time,
  visited: s.visitedAt !== null,
});

export async function buildApp(opts: {
  db: Db;
  auth: Auth;
  logger?: FastifyServerOptions["logger"];
}) {
  const { db, auth } = opts;
  const app = Fastify({ logger: opts.logger ?? false, trustProxy: true, bodyLimit: 64 * 1024 });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(helmet);
  await app.register(rateLimit, {
    max: 200,
    timeWindow: "1 minute",
    // People share one address behind the frontend, so count per login where we can.
    keyGenerator: (req) => {
      const token = req.headers.authorization;
      return token ? createHash("sha256").update(token).digest("hex") : req.ip;
    },
  });

  app.setErrorHandler((err: FastifyError, req, reply) => {
    if (err.validation) {
      return reply.code(400).send({ message: err.validation[0]?.message ?? "Check the details" });
    }
    const status = err.statusCode ?? 500;
    if (status >= 500) {
      req.log.error(err);
      return reply.code(500).send({ message: "Something went wrong on our side" });
    }
    return reply.code(status).send({ message: err.message });
  });
  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ message: "Not found" }));

  app.get("/health", async () => ({ ok: true }));

  if (auth.devLogin) {
    const { devLogin } = auth;
    app.withTypeProvider<ZodTypeProvider>().post(
      "/dev/login",
      { schema: { body: z.object({ name: z.string().trim().min(1).max(80) }) } },
      async (req) => ({ token: await devLogin(req.body.name) }),
    );
  }

  // Everything below needs a login.
  await app.register(async (secured) => {
    const api = secured.withTypeProvider<ZodTypeProvider>();
    const known = new Set<string>();

    api.decorateRequest("user", null as unknown as Identity);
    api.addHook("onRequest", async (req) => {
      const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
      if (!token) throw new HttpError(401, "Please log in");
      try {
        req.user = await auth.verify(token);
      } catch {
        throw new HttpError(401, "Please log in again");
      }
      if (!known.has(req.user.id)) {
        await db.insert(users).values(req.user).onConflictDoNothing();
        known.add(req.user.id);
      }
    });

    /** Someone else's trip looks the same as one that doesn't exist. */
    const findTrip = async (tx: Db, tripId: string, userId: string, lock = false) => {
      const query = tx
        .select()
        .from(trips)
        .where(and(eq(trips.id, tripId), eq(trips.ownerId, userId)));
      const [found] = lock ? await query.for("update") : await query;
      if (!found) throw new HttpError(404, "Trip not found");
      return found;
    };

    const checkDay = (trip: typeof trips.$inferSelect, day: number) => {
      const days = dayCount(trip);
      if (days === 0) throw new HttpError(400, "Add trip dates first");
      if (day > days) throw new HttpError(400, `This trip has ${days} days`);
    };

    api.get("/me", { schema: { response: { 200: z.object({ name: z.string() }) } } }, async (req) => ({
      name: req.user.name,
    }));

    api.get("/trips", { schema: { response: { 200: z.array(tripSchema) } } }, async (req) => {
      const rows = await db
        .select()
        .from(trips)
        .where(eq(trips.ownerId, req.user.id))
        .orderBy(sql`${trips.startDate} asc nulls last`, asc(trips.createdAt));
      return rows.map(toTrip);
    });

    api.post(
      "/trips",
      { schema: { body: tripInput, response: { 201: tripSchema } } },
      async (req, reply) => {
        const [row] = await db
          .insert(trips)
          .values({ ...req.body, ownerId: req.user.id })
          .returning();
        return reply.code(201).send(toTrip(row!));
      },
    );

    api.get(
      "/trips/:tripId",
      { schema: { params: tripParams, response: { 200: tripDetail } } },
      async (req) => {
        const trip = await findTrip(db, req.params.tripId, req.user.id);
        const rows = await db
          .select()
          .from(stops)
          .where(eq(stops.tripId, trip.id))
          .orderBy(asc(stops.day), sql`${stops.time} asc nulls last`, asc(stops.createdAt));
        return { ...toTrip(trip), stops: rows.map(toStop) };
      },
    );

    api.put(
      "/trips/:tripId",
      { schema: { params: tripParams, body: tripInput, response: { 200: tripSchema } } },
      async (req) =>
        db.transaction(async (tx) => {
          const trip = await findTrip(tx as Db, req.params.tripId, req.user.id, true);
          // Never drop places silently when a trip gets shorter.
          const [lost] = await tx
            .select({ day: stops.day })
            .from(stops)
            .where(and(eq(stops.tripId, trip.id), gt(stops.day, dayCount(req.body))))
            .limit(1);
          if (lost) {
            throw new HttpError(409, `Move or delete the places on day ${lost.day} first`);
          }
          const [row] = await tx
            .update(trips)
            .set(req.body)
            .where(eq(trips.id, trip.id))
            .returning();
          return toTrip(row!);
        }),
    );

    api.delete("/trips/:tripId", { schema: { params: tripParams } }, async (req, reply) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      await db.delete(trips).where(eq(trips.id, trip.id));
      return reply.code(204).send();
    });

    api.post(
      "/trips/:tripId/stops",
      { schema: { params: tripParams, body: stopInput, response: { 201: stopSchema } } },
      async (req, reply) => {
        const row = await db.transaction(async (tx) => {
          const trip = await findTrip(tx as Db, req.params.tripId, req.user.id, true);
          checkDay(trip, req.body.day);
          const [created] = await tx
            .insert(stops)
            .values({ ...req.body, tripId: trip.id })
            .returning();
          return created!;
        });
        return reply.code(201).send(toStop(row));
      },
    );

    api.patch(
      "/trips/:tripId/stops/:stopId",
      { schema: { params: stopParams, body: stopPatch, response: { 200: stopSchema } } },
      async (req) =>
        db.transaction(async (tx) => {
          const trip = await findTrip(tx as Db, req.params.tripId, req.user.id, true);
          const { visited, ...fields } = req.body;
          if (fields.day !== undefined) checkDay(trip, fields.day);
          const [row] = await tx
            .update(stops)
            .set({
              ...fields,
              ...(visited === undefined ? {} : { visitedAt: visited ? new Date() : null }),
            })
            .where(and(eq(stops.id, req.params.stopId), eq(stops.tripId, trip.id)))
            .returning();
          if (!row) throw new HttpError(404, "Place not found");
          return toStop(row);
        }),
    );

    api.delete(
      "/trips/:tripId/stops/:stopId",
      { schema: { params: stopParams } },
      async (req, reply) => {
        const trip = await findTrip(db, req.params.tripId, req.user.id);
        const [row] = await db
          .delete(stops)
          .where(and(eq(stops.id, req.params.stopId), eq(stops.tripId, trip.id)))
          .returning({ id: stops.id });
        if (!row) throw new HttpError(404, "Place not found");
        return reply.code(204).send();
      },
    );
  });

  return app;
}
