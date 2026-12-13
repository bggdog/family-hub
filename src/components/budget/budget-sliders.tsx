"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Minus, Plus } from "lucide-react";
import { setCategoryBudget } from "@/app/(app)/budget/actions";
import { CATEGORY_META } from "@/components/budget/category-meta";
import { Slider } from "@/components/ui/slider";
import {
  LIMIT_MAX_CENTS,
  LIMIT_MIN_CENTS,
  LIMIT_STEP_CENTS,
  householdLimit,
  type CategoryLimits,
} from "@/lib/budget/budget-limits";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  type Category,
} from "@/lib/budget/categories";
import { formatCents } from "@/lib/budget/money";
import { cn } from "@/lib/utils";

function clampToStep(cents: number): number {
  const stepped = Math.round(cents / LIMIT_STEP_CENTS) * LIMIT_STEP_CENTS;
  return Math.min(Math.max(stepped, LIMIT_MIN_CENTS), LIMIT_MAX_CENTS);
}

export function BudgetSliders({ limits }: { limits: CategoryLimits }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  // Local values track the drag; the server is only told on release.
  const [values, setValues] = useState<CategoryLimits>(limits);
  const [savingCategory, setSavingCategory] = useState<Category | null>(null);
  const [savedCategory, setSavedCategory] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);

  function commit(category: Category, limitCents: number) {
    setError(null);
    setSavingCategory(category);

    const formData = new FormData();
    formData.set("category", category);
    formData.set("limitCents", String(limitCents));

    startTransition(async () => {
      const result = await setCategoryBudget(formData);
      setSavingCategory(null);

      if (!result.ok) {
        setError(result.error);
        // Put the slider back where the server still has it.
        setValues((current) => ({ ...current, [category]: limits[category] }));
        return;
      }

      setSavedCategory(category);
      setTimeout(() => setSavedCategory(null), 1600);
      router.refresh();
    });
  }

  function nudge(category: Category, direction: 1 | -1) {
    const next = clampToStep(values[category] + direction * LIMIT_STEP_CENTS);
    if (next === values[category]) return;
    setValues((current) => ({ ...current, [category]: next }));
    commit(category, next);
  }

  const total = householdLimit(values);

  return (
    <div className="fh-card p-5">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h2 className="font-heading text-base font-bold tracking-tight">
          Weekly limits
        </h2>
        <p className="text-sm font-bold tabular-nums">{formatCents(total)}</p>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        Changes apply to this week and every week after it. Past weeks keep the
        limits they were scored against.
      </p>

      <ul className="space-y-5">
        {CATEGORIES.map((category) => {
          const meta = CATEGORY_META[category];
          const Icon = meta.icon;
          const value = values[category];
          const atMin = value <= LIMIT_MIN_CENTS;
          const atMax = value >= LIMIT_MAX_CENTS;

          return (
            <li key={category}>
              <div className="mb-2 flex items-center gap-2">
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full",
                    meta.tint,
                    meta.color,
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={2.4} aria-hidden />
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-bold">
                  {CATEGORY_LABELS[category]}
                </span>

                <AnimatePresence mode="wait">
                  {savingCategory === category ? (
                    <motion.span
                      key="saving"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-muted-foreground"
                    >
                      <Loader2 className="size-3.5 animate-spin" />
                      <span className="sr-only">Saving</span>
                    </motion.span>
                  ) : savedCategory === category ? (
                    <motion.span
                      key="saved"
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-good"
                    >
                      <Check className="size-3.5" strokeWidth={3} />
                      <span className="sr-only">Saved</span>
                    </motion.span>
                  ) : null}
                </AnimatePresence>

                <span className="w-16 text-right text-sm font-bold tabular-nums">
                  {formatCents(value)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <StepButton
                  label={`Decrease ${CATEGORY_LABELS[category]} limit`}
                  disabled={atMin}
                  onClick={() => nudge(category, -1)}
                >
                  <Minus className="size-4" strokeWidth={3} />
                </StepButton>

                <Slider
                  value={[value]}
                  min={LIMIT_MIN_CENTS}
                  max={LIMIT_MAX_CENTS}
                  step={LIMIT_STEP_CENTS}
                  aria-label={`${CATEGORY_LABELS[category]} weekly limit`}
                  onValueChange={([next]) =>
                    setValues((current) => ({ ...current, [category]: next }))
                  }
                  // One write per adjustment, not one per pixel of drag.
                  onValueCommit={([next]) => commit(category, next)}
                  className="flex-1"
                />

                <StepButton
                  label={`Increase ${CATEGORY_LABELS[category]} limit`}
                  disabled={atMax}
                  onClick={() => nudge(category, 1)}
                >
                  <Plus className="size-4" strokeWidth={3} />
                </StepButton>
              </div>
            </li>
          );
        })}
      </ul>

      <AnimatePresence>
        {error ? (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 rounded-xl bg-over-soft px-3 py-2 text-sm font-medium text-over"
          >
            {error}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      whileTap={{ scale: 0.88 }}
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-foreground transition hover:bg-accent disabled:opacity-35"
    >
      {children}
    </motion.button>
  );
}
