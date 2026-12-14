import {
  addDays,
  addMonthsToFirst,
  dayOfMonth,
  daysBetween,
  daysInMonthOf,
  maxIso,
  minIso,
  weekdayOf,
} from "@/lib/dates";

export type TaskFreq =
  | "daily"
  | "weekdays"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "custom";

export const TASK_FREQS: readonly TaskFreq[] = [
  "daily",
  "weekdays",
  "weekly",
  "biweekly",
  "monthly",
  "custom",
];

export const FREQ_LABELS: Record<TaskFreq, string> = {
  daily: "Every day",
  weekdays: "Weekdays",
  weekly: "Every week",
  biweekly: "Every 2 weeks",
  monthly: "Every month",
  custom: "Certain days each week…",
};

/** Short form for a chip next to a task. */
export const FREQ_SHORT: Record<TaskFreq, string> = {
  daily: "Daily",
  weekdays: "Mon–Fri",
  weekly: "Weekly",
  biweekly: "2-weekly",
  monthly: "Monthly",
  custom: "Chosen days",
};

export const WEEKDAY_NAMES = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

/** Initials for the day picker; Tue/Thu and Sat/Sun repeat by design. */
export const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"] as const;

/** "1,3" as stored becomes [1, 3]; anything malformed becomes []. */
export function parseWeekdays(raw: string | null | undefined): number[] {
  if (!raw) return [];
  const days = raw
    .split(",")
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
  return [...new Set(days)].sort((a, b) => a - b);
}

/**
 * Adds or removes a day, returned sorted.
 *
 * Callers apply this to their previous state rather than to a captured prop:
 * two taps inside one React batch would otherwise both read the same stale
 * array, and the second would undo the first.
 */
export function toggleWeekday(days: number[], day: number): number[] {
  return days.includes(day)
    ? days.filter((d) => d !== day)
    : [...days, day].sort((a, b) => a - b);
}

export function serializeWeekdays(days: number[]): string {
  return [...new Set(days)]
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    .sort((a, b) => a - b)
    .join(",");
}

/** "Mon & Wed", "Mon, Wed & Fri" — how the repeat reads in a list. */
export function describeWeekdays(days: number[]): string {
  const names = days.map((d) => WEEKDAY_NAMES[d]);
  if (names.length === 0) return "No days";
  if (names.length === 1) return names[0];
  if (names.length === 7) return "Every day";
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

/** What to show for a repeat rule, resolving custom days to their names. */
export function describeRecurrence(
  freq: TaskFreq,
  byWeekdays: number[] | null | undefined,
): string {
  if (freq === "custom") return describeWeekdays(byWeekdays ?? []);
  return FREQ_LABELS[freq];
}

export function isTaskFreq(value: string): value is TaskFreq {
  return (TASK_FREQS as readonly string[]).includes(value);
}

export type SeriesRule = {
  freq: TaskFreq;
  /** First occurrence, YYYY-MM-DD. */
  startDate: string;
  /** Inclusive last date, or null for "forever". */
  endDate?: string | null;
  /**
   * Days of the week a "custom" rule falls on, 0 = Sunday. Ignored by every
   * other frequency.
   */
  byWeekdays?: number[] | null;
};

/**
 * Nothing sensible comes of expanding a decade of daily tasks into one view,
 * so a single call is capped well above any range the UI asks for.
 */
const MAX_OCCURRENCES = 1000;

/**
 * Every date this rule falls on within [from, to], inclusive.
 *
 * Monthly keeps the day of the month from the start date and clamps to the
 * last day in shorter months, so a task set for the 31st still lands in
 * February rather than silently skipping it.
 */
export function occurrencesBetween(
  rule: SeriesRule,
  from: string,
  to: string,
): string[] {
  const windowStart = maxIso(from, rule.startDate);
  const windowEnd = rule.endDate ? minIso(to, rule.endDate) : to;
  if (windowStart > windowEnd) return [];

  const dates: string[] = [];
  const push = (date: string) => {
    if (date >= windowStart && date <= windowEnd) dates.push(date);
  };

  switch (rule.freq) {
    case "daily": {
      for (
        let date = windowStart;
        date <= windowEnd && dates.length < MAX_OCCURRENCES;
        date = addDays(date, 1)
      ) {
        push(date);
      }
      break;
    }

    case "weekdays": {
      for (
        let date = windowStart;
        date <= windowEnd && dates.length < MAX_OCCURRENCES;
        date = addDays(date, 1)
      ) {
        const weekday = weekdayOf(date);
        if (weekday >= 1 && weekday <= 5) push(date);
      }
      break;
    }

    case "weekly":
    case "biweekly": {
      const step = rule.freq === "weekly" ? 7 : 14;
      // Jump straight to the first occurrence inside the window rather than
      // walking from the start date, which could be years earlier.
      const elapsed = daysBetween(rule.startDate, windowStart);
      const skipped = Math.max(0, Math.ceil(elapsed / step));
      for (
        let date = addDays(rule.startDate, skipped * step);
        date <= windowEnd && dates.length < MAX_OCCURRENCES;
        date = addDays(date, step)
      ) {
        push(date);
      }
      break;
    }

    case "custom": {
      // Picked days of the week, every week: "Mondays and Wednesdays".
      const days = new Set(rule.byWeekdays ?? []);
      if (days.size === 0) break;
      for (
        let date = windowStart;
        date <= windowEnd && dates.length < MAX_OCCURRENCES;
        date = addDays(date, 1)
      ) {
        if (days.has(weekdayOf(date))) push(date);
      }
      break;
    }

    case "monthly": {
      const targetDay = dayOfMonth(rule.startDate);
      let monthCursor = addMonthsToFirst(windowStart, 0);
      while (monthCursor <= windowEnd && dates.length < MAX_OCCURRENCES) {
        const day = Math.min(targetDay, daysInMonthOf(monthCursor));
        push(addDays(monthCursor, day - 1));
        monthCursor = addMonthsToFirst(monthCursor, 1);
      }
      break;
    }
  }

  return dates;
}

/** The first occurrence on or after `date`, or null once the series has ended. */
export function nextOccurrenceOnOrAfter(
  rule: SeriesRule,
  date: string,
): string | null {
  // A month and a half covers the longest gap any frequency here can have.
  const horizon = addDays(date, 62);
  return occurrencesBetween(rule, date, horizon)[0] ?? null;
}

export function occursOn(rule: SeriesRule, date: string): boolean {
  return occurrencesBetween(rule, date, date).length === 1;
}
