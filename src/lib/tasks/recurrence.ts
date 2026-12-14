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

export type TaskFreq = "daily" | "weekdays" | "weekly" | "biweekly" | "monthly";

export const TASK_FREQS: readonly TaskFreq[] = [
  "daily",
  "weekdays",
  "weekly",
  "biweekly",
  "monthly",
];

export const FREQ_LABELS: Record<TaskFreq, string> = {
  daily: "Every day",
  weekdays: "Weekdays",
  weekly: "Every week",
  biweekly: "Every 2 weeks",
  monthly: "Every month",
};

/** Short form for a chip next to a task. */
export const FREQ_SHORT: Record<TaskFreq, string> = {
  daily: "Daily",
  weekdays: "Mon–Fri",
  weekly: "Weekly",
  biweekly: "2-weekly",
  monthly: "Monthly",
};

export function isTaskFreq(value: string): value is TaskFreq {
  return (TASK_FREQS as readonly string[]).includes(value);
}

export type SeriesRule = {
  freq: TaskFreq;
  /** First occurrence, YYYY-MM-DD. */
  startDate: string;
  /** Inclusive last date, or null for "forever". */
  endDate?: string | null;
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
