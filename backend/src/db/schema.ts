import { covers, type Photo, replies } from "@tripmate/shared";
import { sql } from "drizzle-orm";
import { boolean, date, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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
    ...photoColumns,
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
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("members_trip_secret_idx").on(t.tripId, t.secretHash)],
).enableRLS();
