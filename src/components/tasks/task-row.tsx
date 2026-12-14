import { Repeat } from "lucide-react";
import {
  toggleTaskOccurrenceAction,
  toggleTodoAction,
} from "@/app/(app)/actions";
import { TodoCheckbox } from "@/components/todo-checkbox";
import { TaskDeleteButton } from "@/components/tasks/task-delete-button";
import { formatTime } from "@/lib/format";
import type { TaskOccurrence } from "@/lib/tasks/store";
import { describeRecurrence, type TaskFreq } from "@/lib/tasks/recurrence";
import { cn } from "@/lib/utils";

/**
 * One task on one day, with its tick box.
 *
 * A one-off toggles its own row; an occurrence of a repeating task toggles
 * only that date, which is why the two post to different actions.
 */
export function TaskRow({
  task,
  ownerColor,
  ownerName,
  dateLabel,
  deletable = true,
}: {
  task: TaskOccurrence;
  ownerColor: string;
  ownerName?: string;
  /** Shown when the row is not obviously about today. */
  dateLabel?: string;
  deletable?: boolean;
}) {
  const isSeries = task.kind === "series";

  return (
    <form
      action={isSeries ? toggleTaskOccurrenceAction : toggleTodoAction}
      className="flex items-center gap-2.5 py-2 px-1"
    >
      {isSeries ? (
        <>
          <input type="hidden" name="seriesId" value={task.id} />
          <input type="hidden" name="date" value={task.date} />
        </>
      ) : (
        <input type="hidden" name="id" value={task.id} />
      )}
      <input type="hidden" name="done" value={String(task.done)} />

      <TodoCheckbox done={task.done} color={ownerColor} />

      <span
        title={task.label}
        className={cn(
          "min-w-0 flex-1 truncate text-sm",
          task.done && "line-through text-muted-foreground",
        )}
      >
        {task.label}
      </span>

      {task.time ? (
        <span className="shrink-0 text-[11px] font-semibold text-muted-foreground tabular-nums">
          {formatTime(task.time)}
        </span>
      ) : null}

      {task.freq ? (
        <span
          title={describeRecurrence(task.freq as TaskFreq, task.byWeekdays)}
          className="flex shrink-0 items-center gap-0.5 text-[10px] font-bold text-muted-foreground"
        >
          <Repeat className="size-3" />
        </span>
      ) : null}

      {dateLabel ? (
        <span className="shrink-0 text-[11px] font-semibold text-muted-foreground">
          {dateLabel}
        </span>
      ) : null}

      {deletable ? (
        <TaskDeleteButton kind={task.kind} id={task.id} label={task.label} />
      ) : null}

      {ownerName ? (
        <span
          title={ownerName}
          className="max-w-[33%] shrink-0 truncate rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ background: ownerColor + "22", color: ownerColor }}
        >
          {ownerName}
        </span>
      ) : null}
    </form>
  );
}
