import { createHash, randomBytes } from "node:crypto";
import { fileLink, invite as inviteSchema, joinInput, upload } from "@tripmate/shared";
import { and, asc, count, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import type { Db } from "./db/client";
import { costs, documents, members, payments, shareLinks, stops, tasks, trips, users } from "./db/schema";
import { toDocument } from "./documents";
import { HttpError } from "./errors";
import { checkUpload, discard, type Files, filePath, needFiles, newUpload } from "./files";
import { payStatus } from "./tracking";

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
export const joinRoutes = (db: Db, files: Files | null) => async (app: FastifyInstance) => {
  const api = app.withTypeProvider<ZodTypeProvider>();

  /** A cancelled link still works for friends the organiser approved, and for nobody else. */
  const open = async (tx: Db, token: string, secret: string | undefined, lock = false) => {
    const query = tx
      .select({ trip: trips, organiser: users.name, upiId: users.upiId, cancelledAt: shareLinks.cancelledAt })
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
    return { trip: found.trip, organiser: found.organiser, upiId: found.upiId, me };
  };

  /** Documents for everyone going, and the ones shared with just this friend. */
  const canOpen = (tripId: string, me: typeof members.$inferSelect) =>
    and(
      eq(documents.tripId, tripId),
      me.reply === "in"
        ? or(eq(documents.forEveryone, true), eq(documents.memberId, me.id))
        : eq(documents.memberId, me.id),
    );

  api.get(
    "/join/:token",
    { schema: { params, response: { 200: inviteSchema } } },
    async (req) => {
      const { trip, organiser, upiId, me } = await open(db, req.params.token, readSecret(req));
      const approved = !!me?.approvedAt;
      const [plan, going, owed, mine, papers] = await Promise.all([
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
        me && approved
          ? db
              .select({ cost: costs, payment: payments })
              .from(costs)
              .leftJoin(payments, and(eq(payments.costId, costs.id), eq(payments.memberId, me.id)))
              .where(eq(costs.tripId, trip.id))
              .orderBy(asc(costs.createdAt))
          : [],
        me && approved
          ? db
              .select()
              .from(tasks)
              .where(and(eq(tasks.tripId, trip.id), eq(tasks.memberId, me.id)))
              .orderBy(sql`${tasks.dueDate} asc nulls last`, asc(tasks.createdAt))
          : [],
        me && approved
          ? db.select().from(documents).where(canOpen(trip.id, me)).orderBy(asc(documents.createdAt))
          : [],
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
          category: s.category,
          photo: s.photo,
        })),
        friends: approved ? going.map((m) => m.name) : [],
        upiId: approved ? upiId : null,
        // Someone who isn't going owes nothing, but a payment they made still shows.
        costs: owed
          .filter(({ payment }) => payment || me?.reply === "in")
          .map(({ cost, payment }) => ({
            id: cost.id,
            name: cost.name,
            amount: cost.amount,
            dueDate: cost.dueDate,
            status: payStatus(payment),
          })),
        tasks: mine.map((t) => ({ id: t.id, name: t.name, dueDate: t.dueDate, done: t.doneAt !== null })),
        documents: papers.map(toDocument),
        idReady: approved && me.idReady,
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

  const approvedFriend = async (tx: Db, token: string, secret: string | undefined, lock = false) => {
    const { trip, me } = await open(tx, token, secret, lock);
    if (!me?.approvedAt) throw new HttpError(403, "The organiser needs to approve you first");
    return { trip, me };
  };
  const mineOnly = { rateLimit: { max: 60, timeWindow: "1 minute" } };

  /** "I've paid", or taking it back. Only the organiser can make it count as paid. */
  api.put(
    "/join/:token/costs/:costId",
    {
      schema: { params: params.extend({ costId: z.uuid() }), body: z.object({ paid: z.boolean(), screenshotId: z.uuid().optional() }) },
      config: mineOnly,
    },
    async (req, reply) => {
      const { screenshotId } = req.body;
      if (req.body.paid && screenshotId) {
        const { trip, me } = await approvedFriend(db, req.params.token, readSecret(req));
        await checkUpload(files, filePath(trip.id, me.id, screenshotId));
      }
      const unused = await db.transaction(async (tx) => {
        const { trip, me } = await approvedFriend(tx as Db, req.params.token, readSecret(req), true);
        const [cost] = await tx
          .select({ id: costs.id })
          .from(costs)
          .where(and(eq(costs.id, req.params.costId), eq(costs.tripId, trip.id)));
        if (!cost) throw new HttpError(404, "This cost was removed");
        if (req.body.paid) {
          if (me.reply !== "in") throw new HttpError(409, "Say you're in first");
          const [added] = await tx
            .insert(payments)
            .values({ costId: cost.id, memberId: me.id, saidAt: new Date(), screenshotId })
            .onConflictDoNothing()
            .returning();
          return added ? null : filePath(trip.id, me.id, screenshotId);
        }
        const [gone] = await tx
          .delete(payments)
          .where(and(eq(payments.costId, cost.id), eq(payments.memberId, me.id), isNull(payments.paidAt)))
          .returning();
        return filePath(trip.id, me.id, gone?.screenshotId);
      });
      await discard(files, req.log, [unused]);
      return reply.code(204).send();
    },
  );

  api.put(
    "/join/:token/tasks/:taskId",
    {
      schema: { params: params.extend({ taskId: z.uuid() }), body: z.object({ done: z.boolean() }) },
      config: mineOnly,
    },
    async (req, reply) => {
      const { trip, me } = await approvedFriend(db, req.params.token, readSecret(req));
      const [row] = await db
        .update(tasks)
        .set({ doneAt: req.body.done ? new Date() : null })
        .where(and(eq(tasks.id, req.params.taskId), eq(tasks.tripId, trip.id), eq(tasks.memberId, me.id)))
        .returning({ id: tasks.id });
      if (!row) throw new HttpError(404, "This task isn't yours any more");
      return reply.code(204).send();
    },
  );

  api.post(
    "/join/:token/costs/:costId/screenshot",
    {
      schema: { params: params.extend({ costId: z.uuid() }), response: { 200: upload } },
      config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
    },
    async (req) => {
      const { trip, me } = await approvedFriend(db, req.params.token, readSecret(req));
      const [open] = await db
        .select({ paid: payments.costId })
        .from(costs)
        .leftJoin(payments, and(eq(payments.costId, costs.id), eq(payments.memberId, me.id)))
        .where(and(eq(costs.id, req.params.costId), eq(costs.tripId, trip.id)));
      if (!open) throw new HttpError(404, "This cost was removed");
      if (open.paid || me.reply !== "in") throw new HttpError(409, "There's nothing to pay here");
      return newUpload(files, trip.id, me.id);
    },
  );

  api.get(
    "/join/:token/documents/:documentId/file",
    { schema: { params: params.extend({ documentId: z.uuid() }), response: { 200: fileLink } }, config: mineOnly },
    async (req) => {
      const { trip, me } = await approvedFriend(db, req.params.token, readSecret(req));
      const [found] = await db
        .select()
        .from(documents)
        .where(and(eq(documents.id, req.params.documentId), canOpen(trip.id, me)));
      if (!found) throw new HttpError(404, "This document was removed");
      return { url: await needFiles(files).link(filePath(trip.id, "organiser", found.fileId)!) };
    },
  );

  api.put(
    "/join/:token/id",
    { schema: { params, body: z.object({ ready: z.boolean() }) }, config: mineOnly },
    async (req, reply) => {
      const { me } = await approvedFriend(db, req.params.token, readSecret(req));
      await db.update(members).set({ idReady: req.body.ready }).where(eq(members.id, me.id));
      return reply.code(204).send();
    },
  );
};
