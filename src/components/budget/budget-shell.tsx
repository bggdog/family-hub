"use client";

import { Suspense, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import type { CategoryProgress } from "@/lib/budget/budget";
import type { BudgetView } from "@/lib/budget/categories";
import type { BudgetMember } from "@/lib/budget/types";
import type { WeekRange } from "@/lib/budget/week";
import { BudgetHeader } from "./budget-header";
import { LogExpenseSheet } from "./log-expense-sheet";
import { LogSheetProvider, useLogSheet } from "./log-sheet-context";

export function BudgetShell({
  children,
  week,
  view,
  members,
  today,
  rows,
  currentMemberId,
}: {
  children: ReactNode;
  week: WeekRange;
  view: BudgetView;
  members: BudgetMember[];
  today: string;
  rows: CategoryProgress[];
  currentMemberId: string | null;
}) {
  return (
    <LogSheetProvider>
      <div className="fh-paper w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-28">
        <Suspense fallback={<div className="mb-6 h-32" />}>
          <BudgetHeader week={week} view={view} members={members} />
        </Suspense>
        {children}
      </div>

      <LogFab />
      <LogExpenseSheet
        today={today}
        rows={rows}
        members={members}
        currentMemberId={currentMemberId}
      />
    </LogSheetProvider>
  );
}

/** Always-reachable quick add, floating clear of the page content. */
function LogFab() {
  const { openLog } = useLogSheet();

  return (
    <motion.button
      type="button"
      onClick={() => openLog()}
      whileTap={{ scale: 0.9 }}
      aria-label="Log an expense"
      className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-6 z-40 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background transition hover:brightness-95"
    >
      <Plus className="size-7" strokeWidth={3} />
    </motion.button>
  );
}
