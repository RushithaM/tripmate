import { createHash, randomBytes } from "node:crypto";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import {
  dayCount,
  me as meSchema,
  nameInput,
  people as peopleSchema,
  photoInput,
  stop as stopSchema,
  stopInput,
  stopPatch,
  trip as tripSchema,
  tripDetail,
  tripInput,
} from "@tripmate/shared";
import { and, asc, eq, gt, isNotNull, isNull, type SQL, sql } from "drizzle-orm";
import Fastify, { type FastifyError, type FastifyServerOptions } from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { z } from "zod";
import type { Auth, Identity } from "./auth";
import type { Db } from "./db/client";
import { costs, documents, members, payments, shareLinks, stops, trips, users } from "./db/schema";
import { documentRoutes } from "./documents";
import { HttpError } from "./errors";
import type { Files } from "./files";
import { joinRoutes, toMember } from "./join";
import { trackingRoutes } from "./tracking";

declare module "fastify" {
  interface FastifyRequest {
    user: Identity;
  }
}

const tripParams = z.object({ tripId: z.uuid() });
const stopParams = tripParams.extend({ stopId: z.uuid() });

const memberParams = tripParams.extend({ memberId: z.uuid() });

const alone = { going: 1, asking: 0, toConfirm: 0, friends: [] as string[], saysPaid: null as string | null };
const toTrip = (t: typeof trips.$inferSelect, counts = alone) => ({
  ...counts,
  id: t.id,
  place: t.place,
  startDate: t.startDate,
  endDate: t.endDate,
  cover: t.cover,
  name: t.name,
  notes: t.notes,
  photo: t.photo,
  photoChecked: t.photoChecked,
});
const toStop = (s: typeof stops.$inferSelect) => ({
  id: s.id,
  name: s.name,
  day: s.day,
  time: s.time,
  category: s.category,
  notes: s.notes,
  visited: s.visitedAt !== null,
  photo: s.photo,
  photoChecked: s.photoChecked,
});
/** A new name means a different place, so its photo goes. */
const forgetPhoto = { photo: null, photoChecked: false };

export async function buildApp(opts: {
  db: Db;
  auth: Auth;
  /** Null when file storage isn't set up. */
  files?: Files | null;
  logger?: FastifyServerOptions["logger"];
}) {
  const { db, auth, files = null } = opts;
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

  // Plans and share links are private, so nothing in between may keep a copy.
  app.addHook("onSend", async (_req, reply) => {
    reply.header("cache-control", "no-store");
  });

  app.setErrorHandler((err: FastifyError, req, reply) => {
    if (err.validation) {
      return reply.code(400).send({ message: err.validation[0]?.message ?? "Check the details" });
    }
    const status = err.statusCode ?? 500;
    if (status >= 500 && !(err instanceof HttpError)) {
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

  if (files?.devRoutes) await app.register(files.devRoutes);
  await app.register(joinRoutes(db, files));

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

    /** Friends going, friends asking and payments to check, for one trip or for all of someone's trips. */
    const countPeople = async (where: SQL) => {
      const rows = await db
        .select({ tripId: members.tripId, name: members.name, reply: members.reply, approvedAt: members.approvedAt })
        .from(members)
        .innerJoin(trips, eq(members.tripId, trips.id))
        .where(where)
        .orderBy(asc(members.createdAt));
      const waiting = await db
        .select({ tripId: costs.tripId, name: members.name })
        .from(payments)
        .innerJoin(costs, eq(payments.costId, costs.id))
        .innerJoin(members, eq(payments.memberId, members.id))
        .innerJoin(trips, eq(costs.tripId, trips.id))
        .where(and(where, isNull(payments.paidAt)))
        .orderBy(asc(payments.saidAt));
      const byTrip = new Map(
        [...new Set(rows.map((r) => r.tripId))].map((id) => {
          const people = rows.filter((r) => r.tripId === id);
          const friends = people.filter((m) => m.approvedAt && m.reply === "in").map((m) => m.name);
          const payers = waiting.filter((w) => w.tripId === id);
          return [
            id,
            {
              going: friends.length + 1,
              asking: people.filter((m) => !m.approvedAt && m.reply !== "no").length,
              toConfirm: payers.length,
              friends,
              saysPaid: payers[0]?.name ?? null,
            },
          ];
        }),
      );
      return (tripId: string) => byTrip.get(tripId) ?? alone;
    };

    const checkDay = (trip: typeof trips.$inferSelect, day: number) => {
      const days = dayCount(trip);
      if (days === 0) throw new HttpError(400, "Add trip dates first");
      if (day > days) throw new HttpError(400, `This trip has ${days} days`);
    };

    api.get("/me", { schema: { response: { 200: meSchema } } }, async (req) => {
      const [me] = await db.select({ name: users.name, upiId: users.upiId }).from(users).where(eq(users.id, req.user.id));
      return me ?? { name: req.user.name, upiId: null };
    });

    api.put("/me/name", { schema: { body: nameInput } }, async (req, reply) => {
      await db.update(users).set({ name: req.body.name }).where(eq(users.id, req.user.id));
      return reply.code(204).send();
    });

    api.get("/trips", { schema: { response: { 200: z.array(tripSchema) } } }, async (req) => {
      const rows = await db
        .select()
        .from(trips)
        .where(eq(trips.ownerId, req.user.id))
        .orderBy(sql`${trips.startDate} asc nulls last`, asc(trips.createdAt));
      const counts = await countPeople(eq(trips.ownerId, req.user.id));
      return rows.map((t) => toTrip(t, counts(t.id)));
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
        const counts = await countPeople(eq(trips.id, trip.id));
        return { ...toTrip(trip, counts(trip.id)), stops: rows.map(toStop) };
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
            .set({ ...req.body, ...(req.body.place === trip.place ? {} : forgetPhoto) })
            .where(eq(trips.id, trip.id))
            .returning();
          return toTrip(row!);
        }),
    );

    api.delete("/trips/:tripId", { schema: { params: tripParams } }, async (req, reply) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      if (files) {
        try {
          await files.removeFolder(trip.id);
        } catch (error) {
          // Never leave someone's files behind without the trip that lists them.
          const [document] = await db.select().from(documents).where(eq(documents.tripId, trip.id)).limit(1);
          const [screenshot] = await db
            .select({ id: payments.screenshotId })
            .from(payments)
            .innerJoin(costs, eq(payments.costId, costs.id))
            .where(and(eq(costs.tripId, trip.id), isNotNull(payments.screenshotId)))
            .limit(1);
          if (document || screenshot) throw error;
          req.log.warn(error);
        }
      }
      await db.transaction(async (tx) => {
        // Costs go first, because a person with a payment can't be deleted.
        await tx.delete(costs).where(eq(costs.tripId, trip.id));
        await tx.delete(trips).where(eq(trips.id, trip.id));
      });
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
          const mine = and(eq(stops.id, req.params.stopId), eq(stops.tripId, trip.id));
          const [before] = await tx.select({ name: stops.name }).from(stops).where(mine);
          if (!before) throw new HttpError(404, "Place not found");
          const renamed = fields.name !== undefined && fields.name !== before.name;
          const [row] = await tx
            .update(stops)
            .set({
              ...fields,
              ...(renamed ? forgetPhoto : {}),
              ...(visited === undefined ? {} : { visitedAt: visited ? new Date() : null }),
            })
            .where(mine)
            .returning();
          return toStop(row!);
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

    // Photos are found by the organiser's phone, because Wikipedia turns busy servers away.
    api.put(
      "/trips/:tripId/photo",
      { schema: { params: tripParams, body: photoInput } },
      async (req, reply) => {
        const trip = await findTrip(db, req.params.tripId, req.user.id);
        await db
          .update(trips)
          .set({ photo: req.body.photo, photoChecked: true })
          .where(and(eq(trips.id, trip.id), eq(trips.place, req.body.name)));
        return reply.code(204).send();
      },
    );

    api.put(
      "/trips/:tripId/stops/:stopId/photo",
      { schema: { params: stopParams, body: photoInput } },
      async (req, reply) => {
        const trip = await findTrip(db, req.params.tripId, req.user.id);
        await db
          .update(stops)
          .set({ photo: req.body.photo, photoChecked: true })
          .where(
            and(
              eq(stops.id, req.params.stopId),
              eq(stops.tripId, trip.id),
              eq(stops.name, req.body.name),
            ),
          );
        return reply.code(204).send();
      },
    );

    const activeLink = async (tx: Db, tripId: string) => {
      const [link] = await tx
        .select({ token: shareLinks.token })
        .from(shareLinks)
        .where(and(eq(shareLinks.tripId, tripId), isNull(shareLinks.cancelledAt)));
      return link?.token ?? null;
    };

    api.get(
      "/trips/:tripId/people",
      { schema: { params: tripParams, response: { 200: peopleSchema } } },
      async (req) => {
        const trip = await findTrip(db, req.params.tripId, req.user.id);
        const rows = await db
          .select()
          .from(members)
          .where(eq(members.tripId, trip.id))
          .orderBy(asc(members.createdAt));
        return { shareToken: await activeLink(db, trip.id), members: rows.map(toMember) };
      },
    );

    /** Returns the trip's working link, making one if there is none. */
    api.post(
      "/trips/:tripId/share",
      { schema: { params: tripParams, response: { 200: z.object({ shareToken: z.string() }) } } },
      async (req) =>
        db.transaction(async (tx) => {
          const trip = await findTrip(tx as Db, req.params.tripId, req.user.id, true);
          const existing = await activeLink(tx as Db, trip.id);
          if (existing) return { shareToken: existing };
          const shareToken = randomBytes(24).toString("base64url");
          await tx.insert(shareLinks).values({ token: shareToken, tripId: trip.id });
          return { shareToken };
        }),
    );

    api.delete("/trips/:tripId/share", { schema: { params: tripParams } }, async (req, reply) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      await db
        .update(shareLinks)
        .set({ cancelledAt: new Date() })
        .where(and(eq(shareLinks.tripId, trip.id), isNull(shareLinks.cancelledAt)));
      return reply.code(204).send();
    });

    api.post(
      "/trips/:tripId/members/:memberId/approve",
      { schema: { params: memberParams } },
      async (req, reply) => {
        const trip = await findTrip(db, req.params.tripId, req.user.id);
        const [row] = await db
          .update(members)
          .set({ approvedAt: new Date() })
          .where(and(eq(members.id, req.params.memberId), eq(members.tripId, trip.id)))
          .returning({ id: members.id });
        if (!row) throw new HttpError(404, "Person not found");
        return reply.code(204).send();
      },
    );

    api.delete(
      "/trips/:tripId/members/:memberId",
      { schema: { params: memberParams } },
      async (req, reply) => {
        const trip = await findTrip(db, req.params.tripId, req.user.id);
        const [paid] = await db
          .select({ cost: costs.name })
          .from(payments)
          .innerJoin(costs, eq(payments.costId, costs.id))
          .where(and(eq(payments.memberId, req.params.memberId), eq(costs.tripId, trip.id)))
          .limit(1);
        if (paid) {
          throw new HttpError(
            409,
            `They have a payment for “${paid.cost}”. Undo it under Money first, so it isn't lost.`,
          );
        }
        const [row] = await db
          .delete(members)
          .where(and(eq(members.id, req.params.memberId), eq(members.tripId, trip.id)))
          .returning({ id: members.id });
        if (!row) throw new HttpError(404, "Person not found");
        return reply.code(204).send();
      },
    );

    trackingRoutes(secured, db, files, findTrip);
    documentRoutes(secured, db, files, findTrip);
  });

  return app;
}
