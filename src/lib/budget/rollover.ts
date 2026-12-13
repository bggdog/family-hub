import { CATEGORIES, type BudgetView, type Category } from "./categories";
import {
  limitsForFilter,
  resolveLimitsForWeek,
  type BudgetRow,
  type CategoryLimits,
} from "./budget-limits";
import { shareForView, type ShareableExpense } from "./shares";
import { getWeekStartOf } from "./week";

/**
 * The first week that accrues a rollover balance. Weeks before this were not
 * tracked here, so their unspent money is not carried forward — otherwise a
 * family that has just started would open on a balance it never saved.
 */
export const ROLLOVER_START_WEEK = "2026-12-13";

/**
 * Groceries is a fixed weekly shop rather than discretionary spending, so it
 * resets every week instead of banking a balance.
 */
export const ROLLOVER_EXCLUDED: readonly Category[] = ["GROCERIES"];

export function rollsOver(category: Category): boolean {
  return !ROLLOVER_EXCLUDED.includes(category);
}

export function emptyCarry(): CategoryLimits {
  return Object.fromEntries(
    CATEGORIES.map((category) => [category, 0]),
  ) as CategoryLimits;
}

export type WeekLedger = {
  limits: CategoryLimits;
  spent: Partial<Record<Category, number>>;
};

/**
 * Folds a run of completed weeks into the balance carried into the next one.
 *
 * The balance runs in both directions: money left unspent is banked, and
 * overspending leaves a deficit to make up. A week's own allowance is its
 * base limit plus whatever was carried in, so a banked balance stays
 * available until it is actually spent.
 */
export function accrueCarry(weeks: WeekLedger[]): CategoryLimits {
  const carry = emptyCarry();

  for (const week of weeks) {
    for (const category of CATEGORIES) {
      if (!rollsOver(category)) continue;
      const allowance = week.limits[category] + carry[category];
      carry[category] = allowance - (week.spent[category] ?? 0);
    }
  }

  return carry;
}

/** Week starts from `from` up to but not including `to`. */
export function weekStartsBetween(from: string, to: string): string[] {
  const weeks: string[] = [];
  let cursor = getWeekStartOf(from);
  const end = getWeekStartOf(to);

  while (cursor < end) {
    weeks.push(cursor);
    const next = new Date(`${cursor}T12:00:00.000Z`);
    next.setUTCDate(next.getUTCDate() + 7);
    cursor = next.toISOString().slice(0, 10);
  }

  return weeks;
}

export type RolloverInput = {
  /** A member id; the household view never accrues a balance. */
  view: BudgetView;
  /** Every member in the family, in the order shares are dealt out. */
  memberIds: string[];
  /** The week being looked at. */
  weekStart: string;
  budgetRows: BudgetRow[];
  /** Every expense from ROLLOVER_START_WEEK up to the viewed week. */
  priorExpenses: (ShareableExpense & { category: Category; spentOn: string })[];
};

/**
 * The balance one member carries into `weekStart`, built from every completed
 * week since tracking began. Family expenses count at the viewer's share.
 */
export function carryIntoWeek({
  view,
  memberIds,
  weekStart,
  budgetRows,
  priorExpenses,
}: RolloverInput): CategoryLimits {
  if (view === "ALL") return emptyCarry();
  if (weekStart <= ROLLOVER_START_WEEK) return emptyCarry();

  const spentByWeek = new Map<string, Partial<Record<Category, number>>>();
  for (const expense of priorExpenses) {
    const week = getWeekStartOf(expense.spentOn);
    const share = shareForView(expense, view, memberIds);
    if (share === 0) continue;

    const totals = spentByWeek.get(week) ?? {};
    totals[expense.category] = (totals[expense.category] ?? 0) + share;
    spentByWeek.set(week, totals);
  }

  const ledgers = weekStartsBetween(ROLLOVER_START_WEEK, weekStart).map(
    (week) => ({
      limits: limitsForFilter(
        resolveLimitsForWeek(budgetRows, week),
        view,
        memberIds.length,
      ),
      spent: spentByWeek.get(week) ?? {},
    }),
  );

  return accrueCarry(ledgers);
}

/** Base limits plus whatever was carried in. */
export function applyCarry(
  limits: CategoryLimits,
  carry: CategoryLimits,
): CategoryLimits {
  const combined = { ...limits };
  for (const category of CATEGORIES) {
    combined[category] = limits[category] + carry[category];
  }
  return combined;
}
