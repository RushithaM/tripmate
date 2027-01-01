import { daysBetween, type Trip } from "@tripmate/shared";

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** Today where the user is, as YYYY-MM-DD. */
export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function tripDates({ startDate, endDate }: Pick<Trip, "startDate" | "endDate">): string {
  if (!startDate || !endDate) return "No dates yet";
  const [sameYear, sameMonth] = [startDate.slice(0, 4) === endDate.slice(0, 4), startDate.slice(0, 7) === endDate.slice(0, 7)];
  const full = { day: "numeric", month: "long", year: "numeric" } as const;
  if (startDate === endDate) return format(startDate, full);
  if (sameMonth) return `${format(startDate, { day: "numeric" })}–${format(endDate, full)}`;
  return `${format(startDate, sameYear ? { day: "numeric", month: "long" } : full)} – ${format(endDate, full)}`;
}

export function countdown(trip: Pick<Trip, "startDate" | "endDate">, now = today()): string {
  if (!trip.startDate || !trip.endDate) return "";
  const days = daysBetween(now, trip.startDate);
  if (days > 1) return `${days} days to go`;
  if (days === 1) return "Tomorrow";
  if (days === 0) return "Starts today";
  return trip.endDate >= now ? "On now" : "";
}

/** Dates without the year, for lists already grouped by year. */
export const shortTripDates = (trip: Pick<Trip, "startDate" | "endDate">) => tripDates(trip).replace(/ \d{4}$/, "");

/** Short dates for a small space: "23–26 Jan". */
export function pillDates({ startDate, endDate }: Pick<Trip, "startDate" | "endDate">): string {
  if (!startDate || !endDate) return "";
  const end = format(endDate, { day: "numeric", month: "short" });
  if (startDate === endDate) return end;
  return `${format(startDate, startDate.slice(0, 7) === endDate.slice(0, 7) ? { day: "numeric" } : { day: "numeric", month: "short" })}–${end}`;
}

/** Whole days until a trip starts: 0 on its first day, below 0 after that. Null without dates. */
export const daysAway = (trip: Pick<Trip, "startDate">, now = today()) => (trip.startDate ? daysBetween(now, trip.startDate) : null);

export const weekday = (date: string) => format(date, { weekday: "short" });
export const dayNumber = (date: string) => format(date, { day: "numeric" });
export const fullWeekday = (date: string) => format(date, { weekday: "long" });
export const longDay = (date: string) => `${fullWeekday(date)} ${format(date, { day: "numeric", month: "long" })}`;

/** The time and its half of the day: ["10:00", "AM"]. */
export function clock(time: string): [string, string] {
  const [hours, minutes] = time.split(":").map(Number) as [number, number];
  return [`${hours % 12 || 12}:${String(minutes).padStart(2, "0")}`, hours < 12 ? "AM" : "PM"];
}

/** The day to open first: today during the trip, otherwise day 1. */
export function currentDay(trip: Pick<Trip, "startDate" | "endDate">, now = today()): number {
  if (!trip.startDate || !trip.endDate || now < trip.startDate || now > trip.endDate) return 1;
  return daysBetween(trip.startDate, now) + 1;
}

export const shortDay = (date: string) => format(date, { day: "numeric", month: "long" });

/** "due 5 January", or "was due 5 January" once the day has passed. */
export const dueText = (date: string, now = today()) => `${date < now ? "was due" : "due"} ${shortDay(date)}`;

export const byDate = (date: string) => `By ${format(date, { day: "numeric", month: "short" })}`;
/** "Fri, 22 Jan 2027" */
export const fullDay = (date: string) => `${weekday(date)}, ${format(date, { day: "numeric", month: "short", year: "numeric" })}`;
export const monthOf = (date: string) => format(date, { month: "short" });

/** Starts a line: "Due 5 January". */
export const capital = (text: string) => text.replace(/^./, (c) => c.toUpperCase());

/** The day of a moment, such as when a friend said they paid. */
export const momentDay = (moment: string, month: "long" | "short" = "long") => new Intl.DateTimeFormat("en-IN", { day: "numeric", month }).format(new Date(moment));

export const rupees = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
