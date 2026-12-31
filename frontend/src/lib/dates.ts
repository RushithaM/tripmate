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

/** The countdown in two parts, for the ticket on My trips: "23" and "days to go". */
export function countdownParts(trip: Pick<Trip, "startDate" | "endDate">, now = today()): [string, string] {
  const text = countdown(trip, now);
  const match = text.match(/^(\d+) (.+)$/);
  return match ? [match[1]!, match[2]!] : ["", text];
}

/** Dates without the year, for lists already grouped by year. */
export const shortTripDates = (trip: Pick<Trip, "startDate" | "endDate">) => tripDates(trip).replace(/ \d{4}$/, "");

export const weekday = (date: string) => format(date, { weekday: "short" });
export const dayNumber = (date: string) => format(date, { day: "numeric" });
export const longDay = (date: string) => format(date, { weekday: "long", day: "numeric", month: "long" });

export function clock(time: string): string {
  const [hours, minutes] = time.split(":").map(Number) as [number, number];
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
}

/** The day to open first: today during the trip, otherwise day 1. */
export function currentDay(trip: Pick<Trip, "startDate" | "endDate">, now = today()): number {
  if (!trip.startDate || !trip.endDate || now < trip.startDate || now > trip.endDate) return 1;
  return daysBetween(trip.startDate, now) + 1;
}

export const shortDay = (date: string) => format(date, { day: "numeric", month: "long" });

/** "due 5 January", or "was due 5 January" once the day has passed. */
export const dueText = (date: string, now = today()) => `${date < now ? "was due" : "due"} ${shortDay(date)}`;

export const rupees = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
