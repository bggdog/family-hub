import {
  CATEGORIES,
  WEEKLY_LIMITS_CENTS,
  isCategory,
  type BudgetView,
  type Category,
} from "./categories";

/**
 * A stored limit change: "from this week onward, this category's weekly limit
 * is limitCents". Weeks earlier than any row fall back to the defaults in
 * categories.ts, so existing history keeps the numbers it always had.
 */
export type BudgetRow = {
  category: Category;
  /** Sunday the limit takes effect, YYYY-MM-DD. */
  weekStart: string;
  limitCents: number;
};

export type CategoryLimits = Record<Category, number>;

/** Slider bounds. Limits are stored in cents and move in whole dollars. */
export const LIMIT_MIN_CENTS = 0;
export const LIMIT_MAX_CENTS = 400_00;
export const LIMIT_STEP_CENTS = 5_00;

/**
 * Per category, the newest row effective on or before `weekStart` wins.
 * Dates are YYYY-MM-DD, so string comparison is chronological.
 */
export function resolveLimitsForWeek(
  rows: BudgetRow[],
  weekStart: string,
): CategoryLimits {
  const limits = { ...WEEKLY_LIMITS_CENTS };
  const winningWeek: Partial<Record<Category, string>> = {};

  for (const row of rows) {
    if (row.weekStart > weekStart) continue;

    const current = winningWeek[row.category];
    if (current === undefined || row.weekStart > current) {
      winningWeek[row.category] = row.weekStart;
      limits[row.category] = row.limitCents;
    }
  }

  return limits;
}

export function householdLimit(limits: CategoryLimits): number {
  return CATEGORIES.reduce((sum, category) => sum + limits[category], 0);
}

/**
 * Limits as a given view should score against them. The household view sees
 * the whole weekly budget; one member on their own sees an equal share of it,
 * so their spending is measured against what is actually theirs to spend.
 */
export function limitsForFilter(
  limits: CategoryLimits,
  view: BudgetView,
  householdSize: number,
): CategoryLimits {
  if (view === "ALL") return limits;

  const people = Math.max(householdSize, 1);
  const share = { ...limits };
  for (const category of CATEGORIES) {
    share[category] = Math.round(limits[category] / people);
  }
  return share;
}

/**
 * Validates a limit submitted from the sliders. Returns the value in cents,
 * or an error message describing what is wrong.
 */
export function parseLimitCents(
  rawCategory: string,
  rawCents: string,
): { category: Category; limitCents: number } | { error: string } {
  if (!isCategory(rawCategory)) {
    return { error: "Unknown category" };
  }

  const limitCents = Number.parseInt(rawCents, 10);
  if (!Number.isFinite(limitCents)) {
    return { error: "Enter a valid amount" };
  }
  if (limitCents < LIMIT_MIN_CENTS || limitCents > LIMIT_MAX_CENTS) {
    return { error: "Weekly limit must be between $0 and $400" };
  }
  if (limitCents % LIMIT_STEP_CENTS !== 0) {
    return { error: "Weekly limit must be a multiple of $5" };
  }

  return { category: rawCategory, limitCents };
}
