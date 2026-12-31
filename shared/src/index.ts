import { z } from "zod";

export const covers = ["beach", "palace", "hills", "forest", "mountains"] as const;
export type Cover = (typeof covers)[number];

export const MAX_TRIP_DAYS = 60;

const DAY_MS = 86_400_000;
const toUtc = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** Days in a trip, counting both ends. A trip without dates is an idea and has 0. */
export function dayCount(trip: { startDate: string | null; endDate: string | null }): number {
  if (!trip.startDate || !trip.endDate) return 0;
  return Math.round((toUtc(trip.endDate) - toUtc(trip.startDate)) / DAY_MS) + 1;
}

/** The calendar date (YYYY-MM-DD) of day 1, 2, 3… */
export function dateOfDay(startDate: string, day: number): string {
  return new Date(toUtc(startDate) + (day - 1) * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

export const tripInput = z
  .object({
    place: z.string().trim().min(1, "Enter a place").max(80, "Keep the place under 80 letters"),
    startDate: z.iso.date("Enter a valid start date").nullable(),
    endDate: z.iso.date("Enter a valid end date").nullable(),
    cover: z.enum(covers),
  })
  .superRefine((trip, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", path: ["endDate"], message });
    if (!trip.startDate !== !trip.endDate) return fail("Add both dates, or leave both empty");
    if (!trip.startDate || !trip.endDate) return;
    if (trip.endDate < trip.startDate) return fail("The trip can't end before it starts");
    if (dayCount(trip) > MAX_TRIP_DAYS) fail(`A trip can be up to ${MAX_TRIP_DAYS} days`);
  });
export type TripInput = z.infer<typeof tripInput>;

const stopFields = {
  name: z.string().trim().min(1, "Enter a place").max(120, "Keep the name under 120 letters"),
  day: z.number().int().min(1).max(MAX_TRIP_DAYS),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time")
    .nullable(),
};

export const stopInput = z.object(stopFields);
export type StopInput = z.infer<typeof stopInput>;

export const stopPatch = z
  .object({ ...stopFields, visited: z.boolean() })
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, "Nothing to change");
export type StopPatch = z.infer<typeof stopPatch>;

export const stop = z.object({
  id: z.uuid(),
  name: z.string(),
  day: z.number(),
  time: z.string().nullable(),
  visited: z.boolean(),
});
export type Stop = z.infer<typeof stop>;

export const trip = z.object({
  id: z.uuid(),
  place: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  cover: z.enum(covers),
});
export type Trip = z.infer<typeof trip>;

export const tripDetail = trip.extend({ stops: z.array(stop) });
export type TripDetail = z.infer<typeof tripDetail>;
