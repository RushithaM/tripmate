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

/** Wikimedia serves full pictures from the first address and resized ones from the second. */
export const isWikimediaImage = (url: string) => /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url);

/** A freely licensed photo on Wikimedia Commons, with the credit its licence asks for. */
export const photo = z.object({
  url: z.string().max(1000).refine(isWikimediaImage, "Only Wikimedia photos can be saved"),
  page: z.string().max(1000).startsWith("https://commons.wikimedia.org/"),
  author: z.string().trim().min(1).max(200),
  license: z.string().trim().min(1).max(100),
  licenseUrl: z.string().max(500).startsWith("https://").nullable(),
});
export type Photo = z.infer<typeof photo>;

/** What the phone found for a place. `name` is what it searched for, so a renamed place ignores it. */
export const photoInput = z.object({ name: z.string().max(120), photo: photo.nullable() });
export type PhotoInput = z.infer<typeof photoInput>;

const photoFields = {
  photo: photo.nullable(),
  /** True once a photo was looked for, or removed, so we don't look again. */
  photoChecked: z.boolean(),
};

export const stop = z.object({
  id: z.uuid(),
  name: z.string(),
  day: z.number(),
  time: z.string().nullable(),
  visited: z.boolean(),
  ...photoFields,
});
export type Stop = z.infer<typeof stop>;

export const trip = z.object({
  id: z.uuid(),
  place: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  cover: z.enum(covers),
  ...photoFields,
  /** People going, counting the organiser. */
  going: z.number(),
  /** Friends waiting for the organiser to approve them. */
  asking: z.number(),
});
export type Trip = z.infer<typeof trip>;

export const tripDetail = trip.extend({ stops: z.array(stop) });
export type TripDetail = z.infer<typeof tripDetail>;

export const replies = ["in", "maybe", "no"] as const;
export type Reply = (typeof replies)[number];

export const joinInput = z.object({
  name: z.string().trim().min(1, "Enter your name").max(40, "Keep your name under 40 letters"),
  reply: z.enum(replies),
});
export type JoinInput = z.infer<typeof joinInput>;

export const member = z.object({
  id: z.uuid(),
  name: z.string(),
  reply: z.enum(replies),
  approved: z.boolean(),
});
export type Member = z.infer<typeof member>;

/** What the organiser sees on the People screen. */
export const people = z.object({ shareToken: z.string().nullable(), members: z.array(member) });
export type People = z.infer<typeof people>;

/** What someone with the share link sees. Times, visits and names stay out until they are approved. */
export const invite = z.object({
  place: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  cover: z.enum(covers),
  photo: photo.nullable(),
  organiser: z.string(),
  going: z.number(),
  me: member.omit({ id: true }).nullable(),
  stops: z.array(
    z.object({ id: z.uuid(), name: z.string(), day: z.number(), time: z.string().nullable(), photo: photo.nullable() }),
  ),
  /** Friends who are going. Empty until approved. */
  friends: z.array(z.string()),
});
export type Invite = z.infer<typeof invite>;
export * from "./places";
