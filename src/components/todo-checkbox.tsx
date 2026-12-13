import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { box: "size-4", icon: "size-2.5" },
  md: { box: "size-[18px]", icon: "size-3" },
} as const;

/**
 * The tick box on a to-do row. It is the submit button of the surrounding
 * toggle form, so it works without JavaScript; `color` tints it with whoever
 * the list belongs to.
 */
export function TodoCheckbox({
  done,
  color,
  size = "sm",
}: {
  done: boolean;
  color?: string;
  size?: keyof typeof SIZES;
}) {
  const { box, icon } = SIZES[size];

  return (
    <button
      type="submit"
      className="shrink-0"
      aria-label={done ? "Mark as not done" : "Mark as done"}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-md border-2 transition",
          box,
          done && !color ? "border-primary bg-primary" : "",
          !done ? "border-border" : "",
        )}
        style={done && color ? { background: color, borderColor: color } : undefined}
      >
        {done ? (
          <Check className={cn(icon, "text-white")} strokeWidth={3.5} />
        ) : null}
      </span>
    </button>
  );
}
