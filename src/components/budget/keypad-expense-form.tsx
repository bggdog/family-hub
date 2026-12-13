"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Delete, Loader2 } from "lucide-react";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  type Category,
} from "@/lib/budget/categories";
import type { BudgetMember } from "@/lib/budget/types";
import { CATEGORY_META } from "@/components/budget/category-meta";
import { OwnerPicker } from "@/components/budget/owner-picker";
import { createExpense } from "@/app/(app)/budget/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Digits typed on the pad, held as a cents string like "1250" → $12.50. */
function formatDigits(digits: string): string {
  const cents = Number.parseInt(digits || "0", 10);
  return (cents / 100).toFixed(2);
}

// The pad works in cents, so there is no decimal point; "00" fills that slot
// because round-dollar amounts are the common case.
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "del"];

export function KeypadExpenseForm({
  today,
  members,
  initialCategory,
  initialOwner,
  onDone,
}: {
  today: string;
  members: BudgetMember[];
  initialCategory: Category;
  /** "family" or a member id — defaults to whoever is signed in. */
  initialOwner: string;
  /** Receives the logged amount and category so the caller can celebrate. */
  onDone: (result: { category: Category; amountCents: number }) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [digits, setDigits] = useState("");
  const [owner, setOwner] = useState(initialOwner);
  const [category, setCategory] = useState<Category>(initialCategory);
  const [merchant, setMerchant] = useState("");
  const [spentOn, setSpentOn] = useState(today);

  const amountCents = Number.parseInt(digits || "0", 10);

  function press(key: string) {
    setError(null);
    if (key === "del") {
      setDigits((d) => d.slice(0, -1));
      return;
    }
    setDigits((d) => {
      if (d === "" && key === "00") return d;
      const next = d + key;
      // Cap at $9,999.99, which the server validates too.
      return Number.parseInt(next, 10) > 999_999 ? d : next.replace(/^0+/, "");
    });
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (amountCents <= 0) {
      setError("Enter an amount first");
      return;
    }

    const formData = new FormData();
    formData.set("owner", owner);
    formData.set("category", category);
    formData.set("amount", formatDigits(digits));
    formData.set("merchant", merchant);
    formData.set("spentOn", spentOn);

    startTransition(async () => {
      const result = await createExpense(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const logged = { category, amountCents };
      setDigits("");
      setMerchant("");
      router.refresh();
      onDone(logged);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Who spent it; the whole family splits the amount evenly */}
      <OwnerPicker members={members} value={owner} onChange={setOwner} />

      {/* Running amount */}
      <div className="rounded-3xl bg-muted px-4 py-5 text-center">
        <motion.p
          key={digits}
          initial={{ scale: 0.96 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 24 }}
          className={cn(
            "font-heading text-5xl font-extrabold tabular-nums",
            amountCents > 0 ? "text-foreground" : "text-muted-foreground/50",
          )}
        >
          ${formatDigits(digits)}
        </motion.p>
      </div>

      {/* Category picker */}
      <div className="grid grid-cols-5 gap-2">
        {CATEGORIES.map((c) => {
          const meta = CATEGORY_META[c];
          const Icon = meta.icon;
          const active = category === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={active}
              title={CATEGORY_LABELS[c]}
              className={cn(
                "flex flex-col items-center gap-1 rounded-2xl border px-1 py-2.5 transition",
                active
                  ? "border-foreground/15 bg-card shadow-sm"
                  : "border-transparent bg-muted/60 hover:bg-muted",
              )}
            >
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full",
                  meta.tint,
                  meta.color,
                )}
              >
                <Icon className="size-4" strokeWidth={2.4} />
              </span>
              <span
                className={cn(
                  "w-full truncate text-center text-[9px] font-bold uppercase tracking-wide",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {meta.short}
              </span>
            </button>
          );
        })}
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((key) => (
          <motion.button
            key={key}
            type="button"
            onClick={() => press(key)}
            whileTap={{ scale: 0.94 }}
            className="flex h-14 items-center justify-center rounded-2xl bg-muted text-2xl font-bold tabular-nums text-foreground transition hover:bg-accent active:bg-accent"
            aria-label={key === "del" ? "Delete last digit" : key}
          >
            {key === "del" ? <Delete className="size-6" /> : key}
          </motion.button>
        ))}
      </div>

      {/* Optional detail */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label
            htmlFor="merchant"
            className="text-[10px] uppercase tracking-wider text-muted-foreground"
          >
            Where
          </Label>
          <Input
            id="merchant"
            name="merchant"
            placeholder="Optional"
            maxLength={120}
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            className="h-11 rounded-xl border-border bg-muted text-base"
          />
        </div>
        <div className="space-y-1.5">
          <Label
            htmlFor="spentOn"
            className="text-[10px] uppercase tracking-wider text-muted-foreground"
          >
            When
          </Label>
          <Input
            id="spentOn"
            name="spentOn"
            type="date"
            required
            value={spentOn}
            max={today}
            onChange={(e) => setSpentOn(e.target.value)}
            className="h-11 rounded-xl border-border bg-muted text-base"
          />
        </div>
      </div>

      <AnimatePresence>
        {error ? (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-xl bg-over-soft px-3 py-2 text-sm font-medium text-over"
          >
            {error}
          </motion.p>
        ) : null}
      </AnimatePresence>

      <motion.button
        type="submit"
        disabled={pending}
        whileTap={{ scale: 0.98 }}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-base font-bold text-primary-foreground shadow-sm transition hover:brightness-95 disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}
        {pending ? "Saving…" : "Log expense"}
      </motion.button>
    </form>
  );
}
