import { HOUSEHOLD_TZ } from "./categories";

export type WeekRange = {
  /** Sunday that starts the week, as YYYY-MM-DD */
  weekStart: string;
  /** Saturday that ends the week, as YYYY-MM-DD */
  weekEnd: string;
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Format a calendar Y-M-D in the household timezone. */
export function formatDateInTz(date: Date, timeZone = HOUSEHOLD_TZ): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")!.value;
  const month = parts.find((p) => p.type === "month")!.value;
  const day = parts.find((p) => p.type === "day")!.value;
  return `${year}-${month}-${day}`;
}

/** Parse YYYY-MM-DD into a UTC noon Date, a stable stand-in for a calendar day. */
export function parseDateOnly(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) throw new Error(`Invalid date: ${isoDate}`);
  const [, y, m, d] = match;
  return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), 12, 0, 0));
}

export function addDays(isoDate: string, days: number): string {
  const date = parseDateOnly(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

/** Sunday that starts the week containing isoDate. Weeks run Sun–Sat. */
export function getWeekStartOf(isoDate: string): string {
  const date = parseDateOnly(isoDate);
  // getUTCDay: 0 Sun … 6 Sat, so Sunday is already offset zero.
  return addDays(isoDate, -date.getUTCDay());
}

export function getWeekRange(dateInWeek: string): WeekRange {
  const weekStart = getWeekStartOf(dateInWeek);
  return { weekStart, weekEnd: addDays(weekStart, 6) };
}

export function getCurrentWeekRange(
  now: Date = new Date(),
  timeZone = HOUSEHOLD_TZ,
): WeekRange {
  return getWeekRange(getWeekStartOf(formatDateInTz(now, timeZone)));
}

export function resolveWeekParam(
  weekParam: string | null | undefined,
  now: Date = new Date(),
  timeZone = HOUSEHOLD_TZ,
): WeekRange {
  const current = getCurrentWeekRange(now, timeZone);
  if (!weekParam || !/^\d{4}-\d{2}-\d{2}$/.test(weekParam)) {
    return current;
  }
  const requested = getWeekRange(weekParam);
  // Do not allow navigating into a future week.
  if (requested.weekStart > current.weekStart) {
    return current;
  }
  return requested;
}

export function shiftWeek(weekStart: string, deltaWeeks: number): string {
  return addDays(weekStart, deltaWeeks * 7);
}

export function formatWeekLabel(week: WeekRange): string {
  const start = parseDateOnly(week.weekStart);
  const end = parseDateOnly(week.weekEnd);
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  };
  const startLabel = start.toLocaleDateString("en-US", opts);
  const endLabel = end.toLocaleDateString("en-US", {
    ...opts,
    year: start.getUTCFullYear() === end.getUTCFullYear() ? undefined : "numeric",
  });
  return `${startLabel} – ${endLabel}, ${end.getUTCFullYear()}`;
}

export function isDateInWeek(isoDate: string, week: WeekRange): boolean {
  return isoDate >= week.weekStart && isoDate <= week.weekEnd;
}

/** Today as YYYY-MM-DD in household TZ. */
export function todayIso(now: Date = new Date(), timeZone = HOUSEHOLD_TZ): string {
  return formatDateInTz(now, timeZone);
}
