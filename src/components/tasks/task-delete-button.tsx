"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import {
  deleteTaskSeriesAction,
  deleteTodoAction,
} from "@/app/(app)/actions";
import { cn } from "@/lib/utils";

/**
 * Removes a task from wherever it is shown.
 *
 * A repeating task has no single occurrence to delete — the rule is the
 * thing — so this takes the whole series away, and says so before it does,
 * since the click might have been aimed at one day's copy.
 */
export function TaskDeleteButton({
  kind,
  id,
  label,
  className,
  iconClassName,
}: {
  kind: "todo" | "series";
  id: string;
  label: string;
  className?: string;
  iconClassName?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onClick(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();

    const message =
      kind === "series"
        ? `Delete “${label}” and every occurrence of it?`
        : `Delete “${label}”?`;
    if (!window.confirm(message)) return;

    const formData = new FormData();
    formData.set("id", id);

    startTransition(async () => {
      if (kind === "series") {
        await deleteTaskSeriesAction(formData);
      } else {
        await deleteTodoAction(formData);
      }
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      disabled={pending}
      aria-label={
        kind === "series" ? `Delete all occurrences of ${label}` : `Delete ${label}`
      }
      title={kind === "series" ? "Delete every occurrence" : "Delete"}
      className={cn(
        "shrink-0 text-muted-foreground transition hover:text-primary disabled:opacity-40",
        className,
      )}
    >
      <Trash2 className={cn("size-3.5", iconClassName)} />
    </button>
  );
}
