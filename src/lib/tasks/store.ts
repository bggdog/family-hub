import "server-only";
import { and, asc, eq, gte, isNotNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { taskCompletions, taskSeries, todos } from "@/db/schema";
import { occurrencesBetween, parseWeekdays, type TaskFreq } from "./recurrence";

export type TaskOwner = {
  ownerType: "family" | "member" | "child";
  ownerId: string | null;
};

/**
 * One task as it appears on a given day. A one-off carries its own id; an
 * occurrence of a series is identified by the series plus its date, since no
 * row exists for it until somebody ticks it off.
 */
export type TaskOccurrence = TaskOwner & {
  /** Stable key for React and for form round-trips. */
  key: string;
  kind: "todo" | "series";
  id: string;
  label: string;
  date: string;
  time: string | null;
  done: boolean;
  freq: TaskFreq | null;
  /** Days a custom repeat falls on, so a row can describe itself. */
  byWeekdays: number[] | null;
};

function sortTasks(a: TaskOccurrence, b: TaskOccurrence): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  // Timed tasks first, in clock order; untimed ones after, alphabetically.
  if (a.time && b.time) return a.time.localeCompare(b.time);
  if (a.time) return -1;
  if (b.time) return 1;
  return a.label.localeCompare(b.label);
}

/**
 * Every task falling between two dates, one-off and recurring together.
 *
 * Recurring dates are worked out here rather than stored, and a completion row
 * is what marks a single occurrence done.
 */
export async function loadTasksInRange(
  familyId: string,
  from: string,
  to: string,
): Promise<TaskOccurrence[]> {
  const [dated, series, completions] = await Promise.all([
    db
      .select()
      .from(todos)
      .where(
        and(
          eq(todos.familyId, familyId),
          isNotNull(todos.dueDate),
          gte(todos.dueDate, from),
          lte(todos.dueDate, to),
        ),
      ),
    db
      .select()
      .from(taskSeries)
      .where(eq(taskSeries.familyId, familyId))
      .orderBy(asc(taskSeries.createdAt)),
    db
      .select()
      .from(taskCompletions)
      .where(
        and(
          eq(taskCompletions.familyId, familyId),
          gte(taskCompletions.occurrenceDate, from),
          lte(taskCompletions.occurrenceDate, to),
        ),
      ),
  ]);

  const doneKeys = new Set(
    completions.map((c) => `${c.seriesId}:${c.occurrenceDate}`),
  );

  const items: TaskOccurrence[] = dated.map((todo) => ({
    key: `todo:${todo.id}`,
    kind: "todo",
    id: todo.id,
    label: todo.label,
    date: todo.dueDate!,
    time: todo.dueTime,
    done: todo.done,
    freq: null,
    byWeekdays: null,
    ownerType: todo.ownerType,
    ownerId: todo.ownerId,
  }));

  for (const row of series) {
    const byWeekdays = parseWeekdays(row.byWeekdays);
    const dates = occurrencesBetween(
      {
        freq: row.freq,
        startDate: row.startDate,
        endDate: row.endDate,
        byWeekdays,
      },
      from,
      to,
    );
    for (const date of dates) {
      items.push({
        key: `${row.id}:${date}`,
        kind: "series",
        id: row.id,
        label: row.label,
        date,
        time: row.dueTime,
        done: doneKeys.has(`${row.id}:${date}`),
        freq: row.freq,
        byWeekdays,
        ownerType: row.ownerType,
        ownerId: row.ownerId,
      });
    }
  }

  return items.sort(sortTasks);
}

export type TaskSeriesRow = typeof taskSeries.$inferSelect;

/** Every repeating task a family has, for the "Repeats" lists. */
export async function loadTaskSeries(familyId: string): Promise<TaskSeriesRow[]> {
  return db
    .select()
    .from(taskSeries)
    .where(eq(taskSeries.familyId, familyId))
    .orderBy(asc(taskSeries.label));
}
