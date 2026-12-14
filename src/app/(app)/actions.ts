"use server";

import { db } from "@/db";
import {
  todos,
  events,
  children,
  routineItems,
  taskSeries,
  taskCompletions,
} from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { parseOwner } from "@/lib/owner";
import { isIsoDate } from "@/lib/dates";
import { todayISO } from "@/lib/format";
import { isTaskFreq, serializeWeekdays } from "@/lib/tasks/recurrence";
import { revalidatePath } from "next/cache";

/** Everywhere a task can show up. */
function revalidateTasks() {
  revalidatePath("/today");
  revalidatePath("/todos");
  revalidatePath("/calendar");
  revalidatePath("/kids");
  revalidatePath("/family");
}

export async function createTodoAction(formData: FormData) {
  const session = await requireSession();
  const label = String(formData.get("label") || "").trim();
  if (!label) return;
  const { ownerType, ownerId } = parseOwner(String(formData.get("owner") || "family"));

  await db.insert(todos).values({
    familyId: session.familyId,
    label,
    ownerType,
    ownerId,
  });

  revalidatePath("/today");
  revalidatePath("/todos");
  revalidatePath("/kids");
}

export async function toggleTodoAction(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") || "");
  const done = String(formData.get("done") || "false") === "true";
  if (!id) return;

  await db
    .update(todos)
    .set({ done: !done })
    .where(and(eq(todos.id, id), eq(todos.familyId, session.familyId)));

  revalidateTasks();
}

export async function createEventAction(formData: FormData) {
  const session = await requireSession();
  const title = String(formData.get("title") || "").trim();
  const date = String(formData.get("date") || "");
  const time = String(formData.get("time") || "").trim();
  if (!title || !date) return;
  const { ownerType, ownerId } = parseOwner(String(formData.get("owner") || "family"));

  await db.insert(events).values({
    familyId: session.familyId,
    title,
    date,
    time: time || null,
    ownerType,
    ownerId,
  });

  revalidatePath("/today");
  revalidatePath("/calendar");
}

export async function createChildAction(formData: FormData) {
  const session = await requireSession();
  const name = String(formData.get("name") || "").trim();
  const color = String(formData.get("color") || "#E8B454");
  const birthday = String(formData.get("birthday") || "").trim();
  const notes = String(formData.get("notes") || "").trim();
  if (!name) return;

  const existing = await db.select().from(children).where(eq(children.familyId, session.familyId));

  await db.insert(children).values({
    familyId: session.familyId,
    name,
    color,
    birthday: birthday || null,
    notes: notes || null,
    sortOrder: String(existing.length),
  });

  revalidatePath("/kids");
  revalidatePath("/family");
  revalidatePath("/today");
  revalidatePath("/todos");
}

export async function createRoutineItemAction(formData: FormData) {
  const session = await requireSession();
  const time = String(formData.get("time") || "").trim();
  const title = String(formData.get("title") || "").trim();
  const icon = String(formData.get("icon") || "⭐").trim() || "⭐";
  const note = String(formData.get("note") || "").trim();
  const { ownerType, ownerId } = parseOwner(String(formData.get("owner") || ""));
  if (!time || !title || ownerType === "family") return;

  const existing = await db
    .select()
    .from(routineItems)
    .where(and(eq(routineItems.ownerType, ownerType), eq(routineItems.ownerId, ownerId ?? "")));

  await db.insert(routineItems).values({
    familyId: session.familyId,
    ownerType,
    ownerId,
    time,
    icon,
    title,
    note: note || null,
    sortOrder: String(existing.length),
  });

  revalidatePath("/kids");
  revalidatePath("/family");
  revalidatePath("/today");
}

export async function deleteRoutineItemAction(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await db.delete(routineItems).where(eq(routineItems.id, id));
  revalidatePath("/kids");
  revalidatePath("/family");
  revalidatePath("/today");
}

export async function deleteTodoAction(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await db
    .delete(todos)
    .where(and(eq(todos.id, id), eq(todos.familyId, session.familyId)));
  revalidateTasks();
}

/**
 * Creates a task, one-off or repeating, for whoever it is assigned to.
 *
 * `repeat` of "none" makes a dated to-do; anything else starts a series whose
 * occurrences are worked out when a date range is displayed. A task with no
 * date at all is still valid — it just lives on the list rather than the
 * calendar.
 */
export async function createTaskAction(formData: FormData) {
  const session = await requireSession();

  const label = String(formData.get("label") || "").trim();
  if (!label) return;

  const { ownerType, ownerId } = parseOwner(
    String(formData.get("owner") || "family"),
  );

  const dateRaw = String(formData.get("date") || "").trim();
  const timeRaw = String(formData.get("time") || "").trim();
  const endRaw = String(formData.get("endDate") || "").trim();
  const repeat = String(formData.get("repeat") || "none").trim();

  const date = isIsoDate(dateRaw) ? dateRaw : null;
  const time = /^\d{2}:\d{2}$/.test(timeRaw) ? timeRaw : null;
  const endDate = isIsoDate(endRaw) ? endRaw : null;

  if (repeat !== "none" && isTaskFreq(repeat)) {
    // A repeat needs a first date; without one, start it today.
    const startDate = date ?? todayISO();
    if (endDate && endDate < startDate) return;

    // "Mondays and Wednesdays" is meaningless without any days picked.
    const byWeekdays = serializeWeekdays(
      formData.getAll("weekdays").map((d) => Number.parseInt(String(d), 10)),
    );
    if (repeat === "custom" && !byWeekdays) return;

    await db.insert(taskSeries).values({
      familyId: session.familyId,
      ownerType,
      ownerId,
      label,
      freq: repeat,
      startDate,
      endDate,
      dueTime: time,
      byWeekdays: repeat === "custom" ? byWeekdays : null,
    });
  } else {
    await db.insert(todos).values({
      familyId: session.familyId,
      label,
      ownerType,
      ownerId,
      dueDate: date,
      dueTime: time,
    });
  }

  revalidateTasks();
}

/**
 * Ticks one occurrence of a repeating task off, or back on. Only that date is
 * touched — next week's copy is unaffected, which is the whole point of
 * keeping completions separate from the series.
 */
export async function toggleTaskOccurrenceAction(formData: FormData) {
  const session = await requireSession();

  const seriesId = String(formData.get("seriesId") || "");
  const date = String(formData.get("date") || "");
  const done = String(formData.get("done") || "false") === "true";
  if (!seriesId || !isIsoDate(date)) return;

  // Confirm the series belongs to this family before writing against it.
  const [series] = await db
    .select({ id: taskSeries.id })
    .from(taskSeries)
    .where(
      and(eq(taskSeries.id, seriesId), eq(taskSeries.familyId, session.familyId)),
    );
  if (!series) return;

  if (done) {
    await db
      .delete(taskCompletions)
      .where(
        and(
          eq(taskCompletions.seriesId, seriesId),
          eq(taskCompletions.occurrenceDate, date),
        ),
      );
  } else {
    await db
      .insert(taskCompletions)
      .values({
        familyId: session.familyId,
        seriesId,
        occurrenceDate: date,
        completedBy: session.memberId,
      })
      .onConflictDoNothing();
  }

  revalidateTasks();
}

/** Removes a repeating task and every record of its occurrences. */
export async function deleteTaskSeriesAction(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") || "");
  if (!id) return;

  await db
    .delete(taskSeries)
    .where(and(eq(taskSeries.id, id), eq(taskSeries.familyId, session.familyId)));

  revalidateTasks();
}
