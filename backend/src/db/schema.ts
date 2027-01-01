import { type Category, covers, documentKinds, fileTypes, type Photo, replies } from "@tripmate/shared";
import { sql } from "drizzle-orm";
import { boolean, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const coverEnum = pgEnum("cover", covers);
export const replyEnum = pgEnum("reply", replies);

const photoColumns = {
  photo: jsonb("photo").$type<Photo>(),
  photoChecked: boolean("photo_checked").notNull().default(false),
};

// Row level security is on with no policies. Supabase also exposes tables through
// its own public API, and this blocks that route. Only our backend can read them.

export const users = pgTable("users", {
  id: uuid("id").primaryKey(), // same id as the Supabase login
  name: text("name").notNull(),
  upiId: text("upi_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const trips = pgTable(
  "trips",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    place: text("place").notNull(),
    startDate: date("start_date", { mode: "string" }),
    endDate: date("end_date", { mode: "string" }),
    cover: coverEnum("cover").notNull(),
    name: text("name"),
    notes: text("notes"),
    ...photoColumns,
    organiserIdReady: boolean("organiser_id_ready").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("trips_owner_idx").on(t.ownerId)],
).enableRLS();

export const stops = pgTable(
  "stops",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    day: integer("day").notNull(),
    time: text("time"), // "HH:MM", local to the place
    category: text("category").$type<Category>(), // null is guessed from the name
    notes: text("notes"),
    visitedAt: timestamp("visited_at", { withTimezone: true }),
    ...photoColumns,
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("stops_trip_idx").on(t.tripId, t.day)],
).enableRLS();

/** Cancelled links are kept, so friends who were already approved can still open theirs. */
export const shareLinks = pgTable(
  "share_links",
  {
    token: text("token").primaryKey(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // One working link per trip.
  (t) => [uniqueIndex("share_links_active_idx").on(t.tripId).where(sql`${t.cancelledAt} is null`)],
).enableRLS();

/** Friends who answered from a share link. They have no login, only a secret cookie. */
export const members = pgTable(
  "members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    secretHash: text("secret_hash").notNull(),
    name: text("name").notNull(),
    reply: replyEnum("reply").notNull(),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    idReady: boolean("id_ready").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("members_trip_secret_idx").on(t.tripId, t.secretHash)],
).enableRLS();

const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** A cost everyone going pays an equal share of. */
export const costs = pgTable(
  "costs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    amount: integer("amount").notNull(), // whole rupees for each person
    dueDate: date("due_date", { mode: "string" }),
    createdAt: created(),
  },
  (t) => [index("costs_trip_idx").on(t.tripId)],
).enableRLS();

/** No row means not paid. A row without paidAt means the friend says they paid. */
export const payments = pgTable(
  "payments",
  {
    costId: uuid("cost_id")
      .notNull()
      .references(() => costs.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "restrict" }), // never lose a payment by removing a person
    saidAt: timestamp("said_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    screenshotId: uuid("screenshot_id"),
  },
  (t) => [primaryKey({ columns: [t.costId, t.memberId] }), index("payments_member_idx").on(t.memberId)],
).enableRLS();

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    // Null is the organiser, who also takes over the tasks of someone removed.
    memberId: uuid("member_id").references(() => members.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    dueDate: date("due_date", { mode: "string" }),
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: created(),
  },
  (t) => [index("tasks_trip_idx").on(t.tripId), index("tasks_member_idx").on(t.memberId)],
).enableRLS();

/** When the organiser opened a reminder in WhatsApp. We can't know if it was sent. */
export const reminders = pgTable(
  "reminders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    costId: uuid("cost_id").references(() => costs.id, { onDelete: "cascade" }),
    taskId: uuid("task_id").references(() => tasks.id, { onDelete: "cascade" }),
    createdAt: created(),
  },
  (t) => [
    index("reminders_member_idx").on(t.memberId),
    index("reminders_cost_idx").on(t.costId),
    index("reminders_task_idx").on(t.taskId),
  ],
).enableRLS();

/** The file itself is in private storage. See files.ts. */
export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: text("kind", { enum: documentKinds }).notNull(),
    forEveryone: boolean("for_everyone").notNull(),
    // One friend who can open it. Without one, and not for everyone, only the organiser can.
    memberId: uuid("member_id").references(() => members.id, { onDelete: "set null" }),
    fileId: uuid("file_id").notNull(),
    type: text("type", { enum: fileTypes }).notNull(),
    createdAt: created(),
  },
  (t) => [index("documents_trip_idx").on(t.tripId), index("documents_member_idx").on(t.memberId)],
).enableRLS();
