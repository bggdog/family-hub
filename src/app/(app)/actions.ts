"use server";

import { db } from "@/db";
import { todos, events, children, routineItems } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { parseOwner } from "@/lib/owner";
import { revalidatePath } from "next/cache";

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
  await requireSession();
  const id = String(formData.get("id") || "");
  const done = String(formData.get("done") || "false") === "true";
  if (!id) return;

  await db.update(todos).set({ done: !done }).where(eq(todos.id, id));

  revalidatePath("/today");
  revalidatePath("/todos");
  revalidatePath("/kids");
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
  await requireSession();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await db.delete(todos).where(eq(todos.id, id));
  revalidatePath("/today");
  revalidatePath("/todos");
  revalidatePath("/kids");
}
