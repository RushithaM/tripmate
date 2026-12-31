import { covers } from "@tripmate/shared";
import { date, index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const coverEnum = pgEnum("cover", covers);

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
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("stops_trip_idx").on(t.tripId, t.day)],
).enableRLS();
