import "server-only";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { categoryBudgets, expenses } from "@/db/schema";
import type { BudgetRow } from "./budget-limits";
import type { Category } from "./categories";
import type { ExpenseRow } from "./types";
import type { WeekRange } from "./week";

/**
 * Expenses over an inclusive span of calendar days, used to replay the
 * completed weeks that a rollover balance is built from.
 */
export async function getExpensesBetween(
  familyId: string,
  fromIso: string,
  toIso: string,
): Promise<ExpenseRow[]> {
  const rows = await db
    .select()
    .from(expenses)
    .where(
      and(
        eq(expenses.familyId, familyId),
        gte(expenses.spentOn, fromIso),
        lte(expenses.spentOn, toIso),
      ),
    )
    .orderBy(asc(expenses.spentOn));

  return rows.map(toExpenseRow);
}

export async function getWeekExpenses(
  familyId: string,
  week: WeekRange,
): Promise<ExpenseRow[]> {
  const rows = await db
    .select()
    .from(expenses)
    .where(
      and(
        eq(expenses.familyId, familyId),
        gte(expenses.spentOn, week.weekStart),
        lte(expenses.spentOn, week.weekEnd),
      ),
    )
    .orderBy(desc(expenses.spentOn), desc(expenses.createdAt));

  return rows.map(toExpenseRow);
}

function toExpenseRow(row: typeof expenses.$inferSelect): ExpenseRow {
  return {
    id: row.id,
    ownerId: row.ownerId,
    category: row.category as Category,
    amountCents: row.amountCents,
    merchant: row.merchant,
    spentOn: row.spentOn,
  };
}

/**
 * Every limit change effective on or before `weekStart`. Resolution happens in
 * resolveLimitsForWeek; this only narrows the rows the database has to return.
 */
export async function getBudgetRowsThrough(
  familyId: string,
  weekStart: string,
): Promise<BudgetRow[]> {
  const rows = await db
    .select()
    .from(categoryBudgets)
    .where(
      and(
        eq(categoryBudgets.familyId, familyId),
        lte(categoryBudgets.weekStart, weekStart),
      ),
    )
    .orderBy(asc(categoryBudgets.weekStart));

  return rows.map((row) => ({
    category: row.category as Category,
    weekStart: row.weekStart,
    limitCents: row.limitCents,
  }));
}

/** Records a category's limit as taking effect from `weekStart` onward. */
export async function saveBudgetLimit(
  familyId: string,
  category: Category,
  weekStart: string,
  limitCents: number,
): Promise<void> {
  await db
    .insert(categoryBudgets)
    .values({ familyId, category, weekStart, limitCents })
    .onConflictDoUpdate({
      target: [
        categoryBudgets.familyId,
        categoryBudgets.category,
        categoryBudgets.weekStart,
      ],
      set: { limitCents, updatedAt: new Date() },
    });
}
