import "server-only";
import {
  buildCategoryProgress,
  householdProgress,
  sumSpent,
  type CategoryProgress,
} from "./budget";
import {
  householdLimit,
  limitsForFilter,
  resolveLimitsForWeek,
  type CategoryLimits,
} from "./budget-limits";
import { resolveView, type BudgetView } from "./categories";
import { companionState, diningRatioFrom, type CompanionState } from "./companion";
import {
  ROLLOVER_START_WEEK,
  applyCarry,
  carryIntoWeek,
  emptyCarry,
} from "./rollover";
import { appearsInView, spentByCategoryForView } from "./shares";
import {
  getBudgetRowsThrough,
  getExpensesBetween,
  getWeekExpenses,
} from "./store";
import type { BudgetMember, ExpenseRow } from "./types";
import {
  addDays,
  getCurrentWeekRange,
  resolveWeekParam,
  todayIso,
  type WeekRange,
} from "./week";

export type WeekPageData = {
  week: WeekRange;
  today: string;
  members: BudgetMember[];
  expenses: ExpenseRow[];
  filteredExpenses: ExpenseRow[];
  rows: CategoryProgress[];
  household: ReturnType<typeof householdProgress>;
  dbError: string | null;
  view: BudgetView;
  companion: CompanionState;
  /**
   * Household limits in force for this week, after any customisations. The
   * rows and household totals above are scored against the current view's
   * share of these, which is an equal split when filtered to one member.
   */
  limits: CategoryLimits;
  /**
   * Balance carried into this week per category, positive when banked and
   * negative when overspent. Always zero in the household view.
   */
  carry: CategoryLimits;
};

/**
 * Limits for the week happening right now, regardless of which week the page
 * is browsing. Settings edits the current week, so it reads from here.
 */
export async function loadCurrentWeekLimits(
  familyId: string,
): Promise<CategoryLimits> {
  const current = getCurrentWeekRange();
  try {
    const rows = await getBudgetRowsThrough(familyId, current.weekStart);
    return resolveLimitsForWeek(rows, current.weekStart);
  } catch {
    return resolveLimitsForWeek([], current.weekStart);
  }
}

export async function loadWeekPageData(options: {
  familyId: string;
  members: BudgetMember[];
  week?: string;
  person?: string;
}): Promise<WeekPageData> {
  const { familyId, members } = options;
  const memberIds = members.map((m) => m.id);
  const week = resolveWeekParam(options.week);
  const view = resolveView(options.person, memberIds);

  let expenses: ExpenseRow[] = [];
  let limits = resolveLimitsForWeek([], week.weekStart);
  let carry = emptyCarry();
  let dbError: string | null = null;

  // Only an individual banks a balance; the household view always shows the
  // family's plain weekly budget.
  const accruesRollover = view !== "ALL" && week.weekStart > ROLLOVER_START_WEEK;

  try {
    const [weekExpenses, budgetRows, priorExpenses] = await Promise.all([
      getWeekExpenses(familyId, week),
      getBudgetRowsThrough(familyId, week.weekStart),
      accruesRollover
        ? getExpensesBetween(
            familyId,
            ROLLOVER_START_WEEK,
            addDays(week.weekStart, -1),
          )
        : Promise.resolve([]),
    ]);
    expenses = weekExpenses;
    limits = resolveLimitsForWeek(budgetRows, week.weekStart);

    if (accruesRollover) {
      carry = carryIntoWeek({
        view,
        memberIds,
        weekStart: week.weekStart,
        budgetRows,
        priorExpenses,
      });
    }
  } catch (error) {
    // Without the database we still render, falling back to the defaults.
    dbError = error instanceof Error ? error.message : "Database unavailable";
  }

  // A member's view includes anything logged for the whole family, since a
  // share of it is theirs; the amounts are split in the totals below.
  const filteredExpenses = expenses.filter((e) => appearsInView(e, view));

  const totals = spentByCategoryForView(filteredExpenses, view, memberIds);
  // Filtering to one member scopes the budget to them as well as the
  // spending, plus anything banked from earlier weeks.
  const viewLimits = applyCarry(
    limitsForFilter(limits, view, memberIds.length),
    carry,
  );
  const rows = buildCategoryProgress(totals, viewLimits);
  const household = householdProgress(
    sumSpent(totals),
    householdLimit(viewLimits),
  );
  const today = todayIso();

  const companion = companionState({
    tone: household.tone,
    remainingCents: household.remainingCents,
    today,
    diningRatio: diningRatioFrom(rows),
    // Judged on the whole family, not the current filter, so the fresh-week
    // greeting does not reappear just because one member spent nothing.
    weekUntouched: expenses.length === 0,
    isCurrentWeek: week.weekStart === getCurrentWeekRange().weekStart,
  });

  return {
    week,
    today,
    members,
    expenses,
    filteredExpenses,
    rows,
    household,
    dbError,
    view,
    companion,
    limits,
    carry,
  };
}
