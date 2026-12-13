"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, X } from "lucide-react";
import { CATEGORY_LABELS, type BudgetView } from "@/lib/budget/categories";
import { shareForView } from "@/lib/budget/shares";
import { formatCents } from "@/lib/budget/money";
import type { BudgetMember, ExpenseRow } from "@/lib/budget/types";
import { deleteExpense } from "@/app/(app)/budget/actions";
import { ExpenseForm } from "./expense-form";
import { Button } from "@/components/ui/button";

function centsToAmountInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function ExpenseList({
  expenses,
  members,
  today,
  view = "ALL",
}: {
  expenses: ExpenseRow[];
  members: BudgetMember[];
  today: string;
  view?: BudgetView;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const memberIds = members.map((m) => m.id);

  function ownerLabel(ownerId: string | null): string {
    if (!ownerId) return "Whole family";
    return members.find((m) => m.id === ownerId)?.name ?? "Former member";
  }

  function ownerColor(ownerId: string | null): string | undefined {
    if (!ownerId) return undefined;
    return members.find((m) => m.id === ownerId)?.color;
  }

  function onDelete(id: string) {
    if (!window.confirm("Delete this expense?")) return;
    setError(null);
    setPendingId(id);
    startTransition(async () => {
      const result = await deleteExpense(id);
      setPendingId(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (editingId === id) setEditingId(null);
      router.refresh();
    });
  }

  if (expenses.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
        No expenses logged for this week yet.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p className="rounded-xl bg-over-soft px-3 py-2 text-sm text-over">
          {error}
        </p>
      ) : null}

      <ul className="space-y-2">
        {expenses.map((expense) => {
          const isEditing = editingId === expense.id;
          const color = ownerColor(expense.ownerId);

          return (
            <li key={expense.id} className="fh-card p-4">
              {isEditing ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wide text-primary">
                      Edit expense
                    </h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Cancel edit"
                      onClick={() => setEditingId(null)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                  <ExpenseForm
                    members={members}
                    maxDate={today}
                    defaults={{
                      id: expense.id,
                      owner: expense.ownerId ?? "family",
                      category: expense.category,
                      amount: centsToAmountInput(expense.amountCents),
                      merchant: expense.merchant ?? "",
                      spentOn: expense.spentOn,
                    }}
                    submitLabel="Save changes"
                    onDone={() => setEditingId(null)}
                  />
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <p className="font-heading text-lg font-bold">
                        {formatCents(expense.amountCents)}
                      </p>
                      {/* In one member's view a family expense only counts for
                          their share, so show how much of it is theirs. */}
                      {view !== "ALL" && expense.ownerId === null ? (
                        <p className="text-xs font-semibold text-muted-foreground">
                          {formatCents(shareForView(expense, view, memberIds))}{" "}
                          counted
                        </p>
                      ) : null}
                      <p className="text-sm text-muted-foreground">
                        {CATEGORY_LABELS[expense.category]}
                      </p>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm">
                      {color ? (
                        <span
                          aria-hidden
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                      ) : null}
                      {ownerLabel(expense.ownerId)}
                      {expense.merchant ? ` · ${expense.merchant}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {expense.spentOn}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Edit expense"
                      onClick={() => setEditingId(expense.id)}
                      className="rounded-full border-border bg-muted text-foreground"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Delete expense"
                      disabled={pendingId === expense.id}
                      onClick={() => onDelete(expense.id)}
                      className="rounded-full border-border bg-muted text-over"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
