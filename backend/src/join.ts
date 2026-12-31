import { createHash, randomBytes } from "node:crypto";
import { invite as inviteSchema, joinInput } from "@tripmate/shared";
import { and, asc, count, eq, isNotNull, sql } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import type { Db } from "./db/client";
import { members, shareLinks, stops, trips, users } from "./db/schema";
import { HttpError } from "./errors";

const COOKIE = "tripmate_friend";
const YEAR = 365 * 24 * 60 * 60;
/** Stops a leaked link from filling the organiser's list. */
const MAX_MEMBERS = 100;

export const toMember = (m: typeof members.$inferSelect) => ({
  id: m.id,
  name: m.name,
  reply: m.reply,
  approved: m.approvedAt !== null,
});

const params = z.object({ token: z.string().min(1).max(64) });
const hash = (secret: string) => createHash("sha256").update(secret).digest("hex");
const readSecret = (req: FastifyRequest) =>
  req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`))?.[1];

/** What friends can do with a share link. There is no login: a secret cookie remembers each friend. */
export const joinRoutes = (db: Db) => async (app: FastifyInstance) => {
  const api = app.withTypeProvider<ZodTypeProvider>();

  /** A cancelled link still works for friends the organiser approved, and for nobody else. */
  const open = async (tx: Db, token: string, secret: string | undefined, lock = false) => {
    const query = tx
      .select({ trip: trips, organiser: users.name, cancelledAt: shareLinks.cancelledAt })
      .from(shareLinks)
      .innerJoin(trips, eq(shareLinks.tripId, trips.id))
      .innerJoin(users, eq(trips.ownerId, users.id))
      .where(eq(shareLinks.token, token));
    const [found] = lock ? await query.for("update", { of: trips }) : await query;
    const [me] =
      found && secret
        ? await tx
            .select()
            .from(members)
            .where(and(eq(members.tripId, found.trip.id), eq(members.secretHash, hash(secret))))
        : [];
    if (!found || (found.cancelledAt && !me?.approvedAt)) {
      throw new HttpError(404, "This link doesn't work any more. Ask your friend for a new one.");
    }
    return { trip: found.trip, organiser: found.organiser, me };
  };

  api.get(
    "/join/:token",
    { schema: { params, response: { 200: inviteSchema } } },
    async (req) => {
      const { trip, organiser, me } = await open(db, req.params.token, readSecret(req));
      const approved = !!me?.approvedAt;
      const [plan, going] = await Promise.all([
        db
          .select()
          .from(stops)
          .where(eq(stops.tripId, trip.id))
          .orderBy(asc(stops.day), sql`${stops.time} asc nulls last`, asc(stops.createdAt)),
        db
          .select({ name: members.name })
          .from(members)
          .where(
            and(eq(members.tripId, trip.id), eq(members.reply, "in"), isNotNull(members.approvedAt)),
          )
          .orderBy(asc(members.createdAt)),
      ]);
      return {
        place: trip.place,
        startDate: trip.startDate,
        endDate: trip.endDate,
        cover: trip.cover,
        photo: trip.photo,
        organiser,
        going: going.length + 1,
        me: me ? toMember(me) : null,
        stops: plan.map((s) => ({
          id: s.id,
          name: s.name,
          day: s.day,
          time: approved ? s.time : null,
          photo: s.photo,
        })),
        friends: approved ? going.map((m) => m.name) : [],
      };
    },
  );

  api.put(
    "/join/:token",
    {
      schema: { params, body: joinInput },
      config: { rateLimit: { max: 20, timeWindow: "1 minute" } },
    },
    async (req, reply) => {
      let secret = readSecret(req);
      await db.transaction(async (tx) => {
        const { trip, me } = await open(tx as Db, req.params.token, secret, true);
        const { name, reply: answer } = req.body;
        if (me) {
          // The organiser approved a name, so it stays the same after that.
          await tx
            .update(members)
            .set({ reply: answer, ...(me.approvedAt ? {} : { name }) })
            .where(eq(members.id, me.id));
          return;
        }
        const [total] = await tx
          .select({ n: count() })
          .from(members)
          .where(eq(members.tripId, trip.id));
        if (total!.n >= MAX_MEMBERS) throw new HttpError(409, "This trip's list is full");
        secret ??= randomBytes(32).toString("base64url");
        await tx.insert(members).values({ tripId: trip.id, secretHash: hash(secret), name, reply: answer });
      });
      const secure = req.protocol === "https" ? "; Secure" : "";
      reply.header(
        "set-cookie",
        `${COOKIE}=${secret}; Path=/api/join; Max-Age=${YEAR}; HttpOnly; SameSite=Lax${secure}`,
      );
      return reply.code(204).send();
    },
  );
};
