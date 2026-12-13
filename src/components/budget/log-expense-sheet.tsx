"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { KeypadExpenseForm } from "@/components/budget/keypad-expense-form";
import { ConfettiBurst } from "@/components/budget/confetti-burst";
import type { CategoryProgress } from "@/lib/budget/budget";
import type { Category } from "@/lib/budget/categories";
import type { BudgetMember } from "@/lib/budget/types";
import { useLogSheet } from "./log-sheet-context";

export function LogExpenseSheet({
  today,
  rows,
  members,
  currentMemberId,
}: {
  today: string;
  rows: CategoryProgress[];
  members: BudgetMember[];
  /** Whoever is signed in, so the form starts on them. */
  currentMemberId: string | null;
}) {
  const { open, setOpen, presetCategory } = useLogSheet();
  const [celebration, setCelebration] = useState(0);

  function handleLogged({
    category,
    amountCents,
  }: {
    category: Category;
    amountCents: number;
  }) {
    setOpen(false);

    // Celebrate only when the expense still leaves the category under its
    // weekly limit — the point is rewarding a good call, not every entry.
    const row = rows.find((r) => r.category === category);
    if (row && row.spentCents + amountCents <= row.limitCents) {
      setCelebration((n) => n + 1);
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[94vh] overflow-y-auto rounded-t-4xl border-border bg-card pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-xl"
        >
          <SheetHeader className="text-left">
            <SheetTitle className="font-heading text-lg font-extrabold tracking-tight">
              Log an expense
            </SheetTitle>
            <SheetDescription>
              Tap it in — takes about five seconds.
            </SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-4">
            <KeypadExpenseForm
              today={today}
              members={members}
              initialCategory={presetCategory ?? "GROCERIES"}
              initialOwner={currentMemberId ?? "family"}
              onDone={handleLogged}
            />
          </div>
        </SheetContent>
      </Sheet>

      <ConfettiBurst trigger={celebration} />
    </>
  );
}
