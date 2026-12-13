import type { BudgetView, Category } from "./categories";

export type ShareableExpense = {
  /** The member who spent it, or null when it was logged for the whole family. */
  ownerId: string | null;
  amountCents: number;
};

/**
 * How much of an expense counts toward the budget currently being viewed.
 *
 * A family expense is shared, so each member carries an equal part of it. An
 * amount that will not divide evenly leaves spare cents, which go to the
 * earliest members in `memberIds` order — fixed rather than rounded
 * independently, so the parts always sum to exactly the amount charged.
 */
export function shareForView(
  expense: ShareableExpense,
  view: BudgetView,
  memberIds: string[],
): number {
  if (view === "ALL") return expense.amountCents;
  if (expense.ownerId === view) return expense.amountCents;
  if (expense.ownerId !== null) return 0;

  const index = memberIds.indexOf(view);
  if (index === -1) return 0;

  const people = Math.max(memberIds.length, 1);
  const base = Math.floor(expense.amountCents / people);
  const spare = expense.amountCents - base * people;
  return base + (index < spare ? 1 : 0);
}

/** True when the expense shows up at all in the given view. */
export function appearsInView(
  expense: { ownerId: string | null },
  view: BudgetView,
): boolean {
  return view === "ALL" || expense.ownerId === view || expense.ownerId === null;
}

/**
 * Totals per category for a view, counting each member's share of anything
 * logged for the whole family.
 */
export function spentByCategoryForView(
  expenses: (ShareableExpense & { category: Category })[],
  view: BudgetView,
  memberIds: string[],
): Partial<Record<Category, number>> {
  const totals: Partial<Record<Category, number>> = {};

  for (const expense of expenses) {
    const share = shareForView(expense, view, memberIds);
    if (share === 0) continue;
    totals[expense.category] = (totals[expense.category] ?? 0) + share;
  }

  return totals;
}
