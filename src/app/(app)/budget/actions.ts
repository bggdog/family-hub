"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { expenses, members } from "@/db/schema";
import { requireSession } from "@/lib/auth";
import { parseLimitCents } from "@/lib/budget/budget-limits";
import { isCategory, type Category } from "@/lib/budget/categories";
import { parseDollarsToCents } from "@/lib/budget/money";
import { saveBudgetLimit } from "@/lib/budget/store";
import { getCurrentWeekRange, todayIso } from "@/lib/budget/week";

export type ActionResult = { ok: true } | { ok: false; error: string };

type ValidatedExpense = {
  ownerId: string | null;
  category: Category;
  amountCents: number;
  merchant: string | null;
  spentOn: string;
};

/**
 * `owner` is either "family" — split across everyone — or the id of a member
 * of this family. An id from another family is rejected rather than silently
 * treated as shared.
 */
async function validateExpenseInput(
  familyId: string,
  formData: FormData,
): Promise<ValidatedExpense | { error: string }> {
  const ownerRaw = String(formData.get("owner") ?? "family");
  const categoryRaw = String(formData.get("category") ?? "");
  const amountRaw = String(formData.get("amount") ?? "");
  const merchantRaw = String(formData.get("merchant") ?? "").trim();
  const spentOnRaw = String(formData.get("spentOn") ?? "");

  let ownerId: string | null = null;
  if (ownerRaw && ownerRaw !== "family") {
    const [member] = await db
      .select({ id: members.id })
      .from(members)
      .where(and(eq(members.id, ownerRaw), eq(members.familyId, familyId)));
    if (!member) return { error: "Choose who spent it" };
    ownerId = member.id;
  }

  if (!isCategory(categoryRaw)) {
    return { error: "Choose a category" };
  }

  const amountCents = parseDollarsToCents(amountRaw);
  if (amountCents === null) {
    return { error: "Enter a valid amount between $0.01 and $9999.99" };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(spentOnRaw)) {
    return { error: "Enter a valid date" };
  }
  if (spentOnRaw > todayIso()) {
    return { error: "Date cannot be in the future" };
  }

  if (merchantRaw.length > 120) {
    return { error: "Merchant must be 120 characters or fewer" };
  }

  return {
    ownerId,
    category: categoryRaw,
    amountCents,
    merchant: merchantRaw || null,
    spentOn: spentOnRaw,
  };
}

export async function createExpense(formData: FormData): Promise<ActionResult> {
  const session = await requireSession();

  const parsed = await validateExpenseInput(session.familyId, formData);
  if ("error" in parsed) return { ok: false, error: parsed.error };

  await db.insert(expenses).values({ familyId: session.familyId, ...parsed });

  revalidatePath("/budget", "layout");
  return { ok: true };
}

export async function updateExpense(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireSession();
  if (!id) return { ok: false, error: "Missing expense id" };

  const parsed = await validateExpenseInput(session.familyId, formData);
  if ("error" in parsed) return { ok: false, error: parsed.error };

  const updated = await db
    .update(expenses)
    .set({ ...parsed, updatedAt: new Date() })
    .where(and(eq(expenses.id, id), eq(expenses.familyId, session.familyId)))
    .returning({ id: expenses.id });

  if (updated.length === 0) return { ok: false, error: "Expense not found" };

  revalidatePath("/budget", "layout");
  return { ok: true };
}

export async function deleteExpense(id: string): Promise<ActionResult> {
  const session = await requireSession();
  if (!id) return { ok: false, error: "Missing expense id" };

  const removed = await db
    .delete(expenses)
    .where(and(eq(expenses.id, id), eq(expenses.familyId, session.familyId)))
    .returning({ id: expenses.id });

  if (removed.length === 0) return { ok: false, error: "Expense not found" };

  revalidatePath("/budget", "layout");
  return { ok: true };
}

/**
 * Sets a category's weekly limit from the current week onward.
 *
 * The effective week is derived on the server rather than accepted from the
 * client, so a caller cannot rewrite the limits of a week that has already
 * been scored.
 */
export async function setCategoryBudget(
  formData: FormData,
): Promise<ActionResult> {
  const session = await requireSession();

  const parsed = parseLimitCents(
    String(formData.get("category") ?? ""),
    String(formData.get("limitCents") ?? ""),
  );
  if ("error" in parsed) {
    return { ok: false, error: parsed.error };
  }

  await saveBudgetLimit(
    session.familyId,
    parsed.category,
    getCurrentWeekRange().weekStart,
    parsed.limitCents,
  );

  revalidatePath("/budget", "layout");
  return { ok: true };
}
