import {
  costInput,
  cost as costSchema,
  fileLink,
  money as moneySchema,
  type PayStatus,
  reminderInput,
  reminder as reminderSchema,
  taskInput,
  task as taskSchema,
  upiInput,
} from "@tripmate/shared";
import { and, asc, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import type { Db } from "./db/client";
import { costs, members, payments, reminders, tasks, type trips, users } from "./db/schema";
import { HttpError } from "./errors";
import { discard, type Files, filePath, needFiles } from "./files";

export type FindTrip = (tx: Db, tripId: string, userId: string, lock?: boolean) => Promise<typeof trips.$inferSelect>;

export const payStatus = (payment: { paidAt: Date | null } | null | undefined): PayStatus =>
  payment ? (payment.paidAt ? "paid" : "said") : "unpaid";

const tripParams = z.object({ tripId: z.uuid() });
const costParams = tripParams.extend({ costId: z.uuid() });
const taskParams = tripParams.extend({ taskId: z.uuid() });

/** The organiser's side of money, tasks and reminders. */
export function trackingRoutes(app: FastifyInstance, db: Db, files: Files | null, findTrip: FindTrip) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  const readCosts = async (tripId: string) => {
    const [all, people, paid] = await Promise.all([
      db.select().from(costs).where(eq(costs.tripId, tripId)).orderBy(asc(costs.createdAt)),
      db
        .select()
        .from(members)
        .where(and(eq(members.tripId, tripId), isNotNull(members.approvedAt)))
        .orderBy(asc(members.createdAt)),
      db
        .select({
          costId: payments.costId,
          memberId: payments.memberId,
          saidAt: payments.saidAt,
          paidAt: payments.paidAt,
          screenshotId: payments.screenshotId,
        })
        .from(payments)
        .innerJoin(costs, eq(payments.costId, costs.id))
        .where(eq(costs.tripId, tripId)),
    ]);
    return all.map((c) => ({
      id: c.id,
      name: c.name,
      amount: c.amount,
      dueDate: c.dueDate,
      shares: people.flatMap((m) => {
        const payment = paid.find((p) => p.costId === c.id && p.memberId === m.id);
        // Someone who can't come any more owes nothing, but what they paid still shows.
        if (!payment && m.reply !== "in") return [];
        return [
          {
            memberId: m.id,
            name: m.name,
            status: payStatus(payment),
            saidAt: payment?.saidAt?.toISOString() ?? null,
            screenshot: !!payment?.screenshotId,
          },
        ];
      }),
    }));
  };
  const readCost = async (tripId: string, costId: string) => {
    const found = (await readCosts(tripId)).find((c) => c.id === costId);
    if (!found) throw new HttpError(404, "Cost not found");
    return found;
  };

  api.put("/me/upi", { schema: { body: upiInput } }, async (req, reply) => {
    await db.update(users).set({ upiId: req.body.upiId }).where(eq(users.id, req.user.id));
    return reply.code(204).send();
  });

  api.get(
    "/trips/:tripId/money",
    { schema: { params: tripParams, response: { 200: moneySchema } } },
    async (req) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const [me] = await db.select({ upiId: users.upiId }).from(users).where(eq(users.id, req.user.id));
      return { upiId: me?.upiId ?? null, costs: await readCosts(trip.id) };
    },
  );

  api.post(
    "/trips/:tripId/costs",
    { schema: { params: tripParams, body: costInput, response: { 201: costSchema } } },
    async (req, reply) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const [row] = await db
        .insert(costs)
        .values({ ...req.body, tripId: trip.id })
        .returning({ id: costs.id });
      return reply.code(201).send(await readCost(trip.id, row!.id));
    },
  );

  api.put(
    "/trips/:tripId/costs/:costId",
    { schema: { params: costParams, body: costInput, response: { 200: costSchema } } },
    async (req) => {
      const { tripId, costId } = req.params;
      await db.transaction(async (tx) => {
        // Friends take the same lock when they say they paid.
        const trip = await findTrip(tx as Db, tripId, req.user.id, true);
        const mine = and(eq(costs.id, costId), eq(costs.tripId, trip.id));
        const [before] = await tx.select().from(costs).where(mine);
        if (!before) throw new HttpError(404, "Cost not found");
        if (before.amount !== req.body.amount) {
          const [paid] = await tx.select().from(payments).where(eq(payments.costId, costId)).limit(1);
          if (paid) {
            throw new HttpError(409, "Someone already paid this amount. Add a new cost for the difference.");
          }
        }
        await tx.update(costs).set(req.body).where(mine);
      });
      return readCost(tripId, costId);
    },
  );

  api.delete("/trips/:tripId/costs/:costId", { schema: { params: costParams } }, async (req, reply) => {
    const trip = await findTrip(db, req.params.tripId, req.user.id);
    const paid = await db.select().from(payments).where(eq(payments.costId, req.params.costId));
    const [row] = await db
      .delete(costs)
      .where(and(eq(costs.id, req.params.costId), eq(costs.tripId, trip.id)))
      .returning({ id: costs.id });
    if (!row) throw new HttpError(404, "Cost not found");
    await discard(files, req.log, paid.map((p) => filePath(trip.id, p.memberId, p.screenshotId)));
    return reply.code(204).send();
  });

  /** Confirms a payment or marks cash as paid. False puts it back to not paid. */
  api.put(
    "/trips/:tripId/costs/:costId/payments/:memberId",
    { schema: { params: costParams.extend({ memberId: z.uuid() }), body: z.object({ paid: z.boolean() }) } },
    async (req, reply) => {
      const { tripId, costId, memberId } = req.params;
      let screenshotId: string | null = null;
      await db.transaction(async (tx) => {
        const trip = await findTrip(tx as Db, tripId, req.user.id, true);
        const [found] = await tx
          .select({ approvedAt: members.approvedAt })
          .from(costs)
          .innerJoin(members, eq(members.tripId, costs.tripId))
          .where(and(eq(costs.id, costId), eq(members.id, memberId), eq(costs.tripId, trip.id)));
        if (!found) throw new HttpError(404, "Cost or person not found");
        if (!found.approvedAt) throw new HttpError(409, "Approve this person first");
        if (req.body.paid) {
          const paidAt = new Date();
          await tx
            .insert(payments)
            .values({ costId, memberId, paidAt })
            .onConflictDoUpdate({
              target: [payments.costId, payments.memberId],
              set: { paidAt: sql`coalesce(${payments.paidAt}, excluded.paid_at)` },
            });
        } else {
          const [gone] = await tx
            .delete(payments)
            .where(and(eq(payments.costId, costId), eq(payments.memberId, memberId)))
            .returning();
          screenshotId = gone?.screenshotId ?? null;
        }
      });
      await discard(files, req.log, [filePath(tripId, memberId, screenshotId)]);
      return reply.code(204).send();
    },
  );

  api.get(
    "/trips/:tripId/costs/:costId/payments/:memberId/screenshot",
    { schema: { params: costParams.extend({ memberId: z.uuid() }), response: { 200: fileLink } } },
    async (req) => {
      const { costId, memberId } = req.params;
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const [found] = await db
        .select({ screenshotId: payments.screenshotId })
        .from(payments)
        .innerJoin(costs, eq(payments.costId, costs.id))
        .where(and(eq(payments.costId, costId), eq(payments.memberId, memberId), eq(costs.tripId, trip.id)));
      const path = filePath(trip.id, memberId, found?.screenshotId);
      if (!path) throw new HttpError(404, "There's no screenshot any more");
      return { url: await needFiles(files).link(path) };
    },
  );

  const readTasks = async (tripId: string) => {
    const rows = await db
      .select({ task: tasks, memberName: members.name })
      .from(tasks)
      .leftJoin(members, eq(tasks.memberId, members.id))
      .where(eq(tasks.tripId, tripId))
      .orderBy(sql`${tasks.doneAt} is not null`, sql`${tasks.dueDate} asc nulls last`, asc(tasks.createdAt));
    return rows.map(({ task, memberName }) => ({
      id: task.id,
      name: task.name,
      memberId: task.memberId,
      memberName,
      dueDate: task.dueDate,
      done: task.doneAt !== null,
    }));
  };
  const checkDoer = async (tripId: string, memberId: string | null) => {
    if (!memberId) return;
    const [found] = await db
      .select({ id: members.id })
      .from(members)
      .where(and(eq(members.id, memberId), eq(members.tripId, tripId), isNotNull(members.approvedAt)));
    if (!found) throw new HttpError(400, "Choose someone on this trip");
  };

  api.get(
    "/trips/:tripId/tasks",
    { schema: { params: tripParams, response: { 200: z.array(taskSchema) } } },
    async (req) => readTasks((await findTrip(db, req.params.tripId, req.user.id)).id),
  );

  api.post("/trips/:tripId/tasks", { schema: { params: tripParams, body: taskInput } }, async (req, reply) => {
    const trip = await findTrip(db, req.params.tripId, req.user.id);
    await checkDoer(trip.id, req.body.memberId);
    await db.insert(tasks).values({ ...req.body, tripId: trip.id });
    return reply.code(204).send();
  });

  api.patch(
    "/trips/:tripId/tasks/:taskId",
    {
      schema: {
        params: taskParams,
        body: taskInput
          .extend({ done: z.boolean() })
          .partial()
          .refine((patch) => Object.keys(patch).length > 0, "Nothing to change"),
      },
    },
    async (req, reply) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const { done, ...fields } = req.body;
      if (fields.memberId) await checkDoer(trip.id, fields.memberId);
      const [row] = await db
        .update(tasks)
        .set({ ...fields, ...(done === undefined ? {} : { doneAt: done ? new Date() : null }) })
        .where(and(eq(tasks.id, req.params.taskId), eq(tasks.tripId, trip.id)))
        .returning({ id: tasks.id });
      if (!row) throw new HttpError(404, "Task not found");
      return reply.code(204).send();
    },
  );

  api.delete("/trips/:tripId/tasks/:taskId", { schema: { params: taskParams } }, async (req, reply) => {
    const trip = await findTrip(db, req.params.tripId, req.user.id);
    const [row] = await db
      .delete(tasks)
      .where(and(eq(tasks.id, req.params.taskId), eq(tasks.tripId, trip.id)))
      .returning({ id: tasks.id });
    if (!row) throw new HttpError(404, "Task not found");
    return reply.code(204).send();
  });

  api.get(
    "/trips/:tripId/reminders",
    { schema: { params: tripParams, response: { 200: z.array(reminderSchema) } } },
    async (req) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const rows = await db
        .select({ reminder: reminders })
        .from(reminders)
        .innerJoin(members, eq(reminders.memberId, members.id))
        .where(eq(members.tripId, trip.id))
        .orderBy(desc(reminders.createdAt))
        .limit(200);
      return rows.map(({ reminder: r }) => ({
        memberId: r.memberId,
        costId: r.costId,
        taskId: r.taskId,
        at: r.createdAt.toISOString(),
      }));
    },
  );

  /** Notes that a reminder was opened in WhatsApp. The organiser sends it there. */
  api.post(
    "/trips/:tripId/reminders",
    { schema: { params: tripParams, body: reminderInput } },
    async (req, reply) => {
      const trip = await findTrip(db, req.params.tripId, req.user.id);
      const { costId, taskId } = req.body;
      const memberIds = [...new Set(req.body.memberIds)];
      const [about] = costId
        ? await db.select({ id: costs.id }).from(costs).where(and(eq(costs.id, costId), eq(costs.tripId, trip.id)))
        : await db.select({ id: tasks.id }).from(tasks).where(and(eq(tasks.id, taskId!), eq(tasks.tripId, trip.id)));
      const people = await db
        .select({ id: members.id })
        .from(members)
        .where(and(eq(members.tripId, trip.id), inArray(members.id, memberIds)));
      if (!about || people.length !== memberIds.length) throw new HttpError(404, "Cost, task or person not found");
      await db.insert(reminders).values(memberIds.map((memberId) => ({ memberId, costId, taskId })));
      return reply.code(204).send();
    },
  );
}
