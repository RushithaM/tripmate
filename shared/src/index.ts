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

/** Words someone may leave out. Null clears them, and leaving the field out keeps what was saved. */
const optionalText = (max: number, name: string) => z.string().trim().max(max, `Keep the ${name} under ${max} letters`).nullable().optional();

export const tripInput = z
  .object({
    place: z.string().trim().min(1, "Enter a place").max(80, "Keep the place under 80 letters"),
    startDate: z.iso.date("Enter a valid start date").nullable(),
    endDate: z.iso.date("Enter a valid end date").nullable(),
    cover: z.enum(covers),
    /** What the group calls the trip, such as "Goa Getaway". */
    name: optionalText(80, "trip name"),
    notes: optionalText(1000, "notes"),
  })
  .superRefine((trip, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", path: ["endDate"], message });
    if (!trip.startDate !== !trip.endDate) return fail("Add both dates, or leave both empty");
    if (!trip.startDate || !trip.endDate) return;
    if (trip.endDate < trip.startDate) return fail("The trip can't end before it starts");
    if (dayCount(trip) > MAX_TRIP_DAYS) fail(`A trip can be up to ${MAX_TRIP_DAYS} days`);
  });
export type TripInput = z.infer<typeof tripInput>;

export const categories = ["sight", "beach", "nature", "food", "stay", "travel"] as const;
export type Category = (typeof categories)[number];

const stopFields = {
  name: z.string().trim().min(1, "Enter a place").max(120, "Keep the name under 120 letters"),
  day: z.number().int().min(1).max(MAX_TRIP_DAYS),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time")
    .nullable(),
  /** Null means it is guessed from the name. */
  category: z.enum(categories).nullable().optional(),
  notes: optionalText(1000, "notes"),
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
  category: z.enum(categories).nullable(),
  /** Only the organiser sees these. */
  notes: z.string().nullable(),
  ...photoFields,
});
export type Stop = z.infer<typeof stop>;

export const trip = z.object({
  id: z.uuid(),
  place: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  cover: z.enum(covers),
  name: z.string().nullable(),
  /** Only the organiser sees these. */
  notes: z.string().nullable(),
  ...photoFields,
  /** People going, counting the organiser. */
  going: z.number(),
  /** Friends waiting for the organiser to approve them. */
  asking: z.number(),
  /** Payments friends say they made, waiting for the organiser to check. */
  toConfirm: z.number(),
  /** Friends who are going, for the organiser's own screens. */
  friends: z.array(z.string()),
  /** The friend whose payment has waited longest. */
  saysPaid: z.string().nullable(),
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

/** A friend says they paid, and the organiser confirms once the money shows in their bank. */
export const payStatuses = ["unpaid", "said", "paid"] as const;
export type PayStatus = (typeof payStatuses)[number];

const dueDate = z.iso.date("Enter a valid date").nullable();

export const costInput = z.object({
  name: z.string().trim().min(1, "Enter what it's for").max(80, "Keep the name under 80 letters"),
  /** Whole rupees for each person. */
  amount: z
    .number("Enter an amount")
    .int("Use whole rupees")
    .min(1, "Enter an amount")
    .max(1_000_000, "That's more than ₹10,00,000 each"),
  dueDate,
});
export type CostInput = z.infer<typeof costInput>;

export const cost = z.object({
  id: z.uuid(),
  name: z.string(),
  amount: z.number(),
  dueDate: z.string().nullable(),
  /** One share for each friend who is going. The organiser's own share counts as paid. */
  shares: z.array(
    z.object({
      memberId: z.uuid(),
      name: z.string(),
      status: z.enum(payStatuses),
      saidAt: z.string().nullable(),
      /** True when the friend added a payment screenshot. */
      screenshot: z.boolean(),
    }),
  ),
});
export type Cost = z.infer<typeof cost>;
export type Share = Cost["shares"][number];

export const upiInput = z.object({
  upiId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{2,100}@[a-zA-Z][a-zA-Z0-9.-]{1,50}$/, "Enter a UPI ID, such as name@bank")
    .nullable(),
});

export const nameInput = z.object({ name: z.string().trim().min(1, "Enter your name").max(80, "Keep your name under 80 letters") });

/** The organiser's own details. The email and password stay with the login service. */
export const me = z.object({ name: z.string(), upiId: z.string().nullable() });
export type Me = z.infer<typeof me>;

export const money = z.object({ upiId: z.string().nullable(), costs: z.array(cost) });
export type Money = z.infer<typeof money>;

export const taskInput = z.object({
  name: z.string().trim().min(1, "Enter a task").max(120, "Keep the task under 120 letters"),
  /** Who does it. Null is the organiser. */
  memberId: z.uuid().nullable(),
  dueDate,
});
export type TaskInput = z.infer<typeof taskInput>;

export const task = z.object({
  id: z.uuid(),
  name: z.string(),
  memberId: z.uuid().nullable(),
  memberName: z.string().nullable(),
  dueDate: z.string().nullable(),
  done: z.boolean(),
});
export type Task = z.infer<typeof task>;

/** A reminder is about one shared cost or one task. */
export const reminderInput = z
  .object({ costId: z.uuid().optional(), taskId: z.uuid().optional(), memberIds: z.array(z.uuid()).min(1).max(100) })
  .refine((r) => !r.costId !== !r.taskId, "Choose a cost or a task");
export type ReminderInput = z.infer<typeof reminderInput>;

export const reminder = z.object({
  memberId: z.uuid(),
  costId: z.uuid().nullable(),
  taskId: z.uuid().nullable(),
  at: z.string(),
});
export type Reminder = z.infer<typeof reminder>;

/** Photos are made smaller on the phone first, so in practice only PDFs get near this. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const fileTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;

/** Where to send a file. It counts once its id is saved with a document or a payment. */
export const upload = z.object({ fileId: z.uuid(), url: z.string() });
export type Upload = z.infer<typeof upload>;
/** A short-lived address that opens a private file. */
export const fileLink = z.object({ url: z.string() });

export const documentKinds = ["travel", "stay", "other"] as const;
export type DocumentKind = (typeof documentKinds)[number];

export const documentInput = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80, "Keep the name under 80 letters"),
  kind: z.enum(documentKinds),
  /** Everyone going, only the organiser, or the organiser and one friend. */
  access: z.union([z.literal("everyone"), z.literal("organiser"), z.uuid()]),
  fileId: z.uuid("Choose a photo or PDF"),
});
export type DocumentInput = z.infer<typeof documentInput>;
/** A new file id replaces the file. */
export const documentPatch = documentInput.partial().refine((p) => Object.keys(p).length > 0, "Nothing to change");
export type DocumentPatch = z.infer<typeof documentPatch>;

export const document = z.object({
  id: z.uuid(),
  name: z.string(),
  kind: z.enum(documentKinds),
  access: z.string(),
  fileId: z.uuid(),
  type: z.enum(fileTypes),
});
export type Document = z.infer<typeof document>;

/** ID cards are never uploaded. Each person only ticks that theirs is ready. */
export const documents = z.object({
  documents: z.array(document),
  ids: z.array(z.object({ memberId: z.uuid().nullable(), name: z.string().nullable(), ready: z.boolean() })),
});
export type Documents = z.infer<typeof documents>;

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
    z.object({ id: z.uuid(), name: z.string(), day: z.number(), time: z.string().nullable(), category: z.enum(categories).nullable(), photo: photo.nullable() }),
  ),
  /** Friends who are going. Empty until approved. */
  friends: z.array(z.string()),
  /** Where to pay the organiser, what to pay, and this friend's own tasks. Empty until approved. */
  upiId: z.string().nullable(),
  costs: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      amount: z.number(),
      dueDate: z.string().nullable(),
      status: z.enum(payStatuses),
    }),
  ),
  tasks: z.array(z.object({ id: z.uuid(), name: z.string(), dueDate: z.string().nullable(), done: z.boolean() })),
  documents: z.array(document),
  idReady: z.boolean(),
});
export type Invite = z.infer<typeof invite>;
export * from "./places";
