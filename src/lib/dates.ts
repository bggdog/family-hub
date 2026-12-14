/**
 * Calendar-day helpers that work on YYYY-MM-DD strings.
 *
 * Dates are held at UTC noon internally, which keeps a "day" a day no matter
 * what timezone the server happens to run in — the trap that makes a task due
 * on the 1st show up on the 30th for half the world.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The household's timezone. Dates are calendar days to the people using the
 * app, so "today" has to be worked out where they live rather than where the
 * server runs — on Vercel that is UTC, which rolls over at 6pm Central.
 */
export const HOUSEHOLD_TZ = "America/Chicago";

/** Today as YYYY-MM-DD in the household's timezone. */
export function todayIn(timeZone: string = HOUSEHOLD_TZ, now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD, which is exactly the shape we store.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isIsoDate(value: string): boolean {
  return ISO_DATE.test(value);
}

export function parseDateOnly(isoDate: string): Date {
  const match = ISO_DATE.exec(isoDate);
  if (!match) throw new Error(`Invalid date: ${isoDate}`);
  const [, y, m, d] = match;
  return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), 12, 0, 0));
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toIsoDate(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function addDays(isoDate: string, days: number): string {
  const date = parseDateOnly(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return toIsoDate(date);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(isoDate: string): number {
  return parseDateOnly(isoDate).getUTCDay();
}

export function dayOfMonth(isoDate: string): number {
  return parseDateOnly(isoDate).getUTCDate();
}

export function daysBetween(fromIso: string, toIso: string): number {
  const ms = parseDateOnly(toIso).getTime() - parseDateOnly(fromIso).getTime();
  return Math.round(ms / 86_400_000);
}

/** Days in the month containing isoDate. */
export function daysInMonthOf(isoDate: string): number {
  const date = parseDateOnly(isoDate);
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0, 12),
  ).getUTCDate();
}

/** First day of the month, n months from the month containing isoDate. */
export function addMonthsToFirst(isoDate: string, months: number): string {
  const date = parseDateOnly(isoDate);
  return toIsoDate(
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1, 12)),
  );
}

export function maxIso(a: string, b: string): string {
  return a > b ? a : b;
}

export function minIso(a: string, b: string): string {
  return a < b ? a : b;
}
