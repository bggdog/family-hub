"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  type Category,
} from "@/lib/budget/categories";
import type { BudgetMember } from "@/lib/budget/types";
import { createExpense, updateExpense } from "@/app/(app)/budget/actions";
import { OwnerPicker } from "@/components/budget/owner-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type ExpenseFormValues = {
  id?: string;
  /** "family" or a member id. */
  owner: string;
  category: Category;
  amount: string;
  merchant: string;
  spentOn: string;
};

export function ExpenseForm({
  defaults,
  members,
  onDone,
  submitLabel = "Log expense",
  maxDate,
}: {
  defaults: ExpenseFormValues;
  members: BudgetMember[];
  onDone?: () => void;
  submitLabel?: string;
  maxDate?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [owner, setOwner] = useState(defaults.owner);
  const [category, setCategory] = useState<Category>(defaults.category);
  const [amount, setAmount] = useState(defaults.amount);
  const [merchant, setMerchant] = useState(defaults.merchant);
  const [spentOn, setSpentOn] = useState(defaults.spentOn);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.set("owner", owner);
    formData.set("category", category);
    formData.set("amount", amount);
    formData.set("merchant", merchant);
    formData.set("spentOn", spentOn);

    startTransition(async () => {
      const result = defaults.id
        ? await updateExpense(defaults.id, formData)
        : await createExpense(formData);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      if (!defaults.id) {
        setAmount("");
        setMerchant("");
      }
      onDone?.();
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <OwnerPicker members={members} value={owner} onChange={setOwner} />

      <div className="space-y-1.5">
        <Label
          htmlFor="amount"
          className="text-[10px] uppercase tracking-wider text-muted-foreground"
        >
          Amount ($)
        </Label>
        <Input
          id="amount"
          name="amount"
          inputMode="decimal"
          placeholder="0.00"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="h-11 rounded-xl border-border bg-muted text-base"
        />
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="category"
          className="text-[10px] uppercase tracking-wider text-muted-foreground"
        >
          Category
        </Label>
        <select
          id="category"
          name="category"
          required
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
          className="flex h-11 w-full rounded-xl border border-border bg-muted px-3 text-base text-foreground outline-none focus-visible:border-primary"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c} className="bg-card">
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="merchant"
          className="text-[10px] uppercase tracking-wider text-muted-foreground"
        >
          Description / Merchant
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
          Date
        </Label>
        <Input
          id="spentOn"
          name="spentOn"
          type="date"
          required
          value={spentOn}
          max={maxDate ?? defaults.spentOn}
          onChange={(e) => setSpentOn(e.target.value)}
          className="h-11 rounded-xl border-border bg-muted text-base"
        />
      </div>

      {error ? (
        <p className="rounded-xl bg-over-soft px-3 py-2 text-sm text-over">
          {error}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={pending}
        className="h-12 w-full rounded-full text-base font-bold"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
