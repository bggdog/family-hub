import Link from "next/link";
import { ChevronRight, Heart } from "lucide-react";
import { db } from "@/db";
import { events, todos, routineItems } from "@/db/schema";
import { and, eq, asc, desc } from "drizzle-orm";
import type { Owner } from "@/lib/data";
import { requireSession } from "@/lib/auth";
import { getFamilyData, resolveOwner } from "@/lib/data";
import { formatTime, formatDateLong, todayISO, birthdayInfo } from "@/lib/format";
import { createTodoAction, toggleTodoAction } from "../actions";
import { loadTasksInRange } from "@/lib/tasks/store";
import { TaskRow } from "@/components/tasks/task-row";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { panelCard, panelCardSm } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TodoCheckbox } from "@/components/todo-checkbox";
import { cn } from "@/lib/utils";

export default async function TodayPage() {
  const session = await requireSession();
  const { members, children } = await getFamilyData(session.familyId);
  const me = members.find((m) => m.id === session.memberId);
  const today = todayISO();

  const todaysEvents = await db
    .select()
    .from(events)
    .where(and(eq(events.familyId, session.familyId), eq(events.date, today)))
    .orderBy(asc(events.time));

  const allTodos = await db
    .select()
    .from(todos)
    .where(eq(todos.familyId, session.familyId))
    .orderBy(asc(todos.done), desc(todos.createdAt));

  // Anything due today, one-off or a date of a repeating task.
  const todaysTasks = await loadTasksInRange(session.familyId, today, today);

  const allRoutineItems = await db
    .select()
    .from(routineItems)
    .where(eq(routineItems.familyId, session.familyId))
    .orderBy(asc(routineItems.sortOrder));

  const upcoming: { owner: Owner; href: string; item: typeof routineItems.$inferSelect }[] = [];
  const seenOwners = new Set<string>();
  for (const item of allRoutineItems) {
    const key = `${item.ownerType}:${item.ownerId}`;
    if (seenOwners.has(key)) continue;
    seenOwners.add(key);
    const owner = resolveOwner(item.ownerType, item.ownerId, members, children);
    if (owner.type === "family" || !owner.id) continue;
    const href = owner.type === "member" ? `/family/${owner.id}` : `/kids/${owner.id}`;
    upcoming.push({ owner, href, item });
  }

  const dueSoon = children
    .map((c) => ({ child: c, info: birthdayInfo(c.birthday) }))
    .find((x) => x.info?.isFuture);

  const greetingName = me?.name?.split(" ")[0] ?? "there";

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-16 flex flex-wrap gap-7">
      {/* Left column */}
      <div className="flex-[999_1_640px] lg:flex-[999_1_420px] xl:flex-[999_1_640px] min-w-0 flex flex-col gap-6">
        <div>
          <h1 className="font-heading text-[28px] sm:text-[30px] font-bold">
            Good day, {greetingName} 👋
          </h1>
          <p className="text-[15px] text-muted-foreground mt-1">
            {formatDateLong(today)} · {todaysEvents.length} event
            {todaysEvents.length === 1 ? "" : "s"},{" "}
            {allTodos.filter((t) => !t.done && !t.dueDate).length +
              todaysTasks.filter((t) => !t.done).length}{" "}
            to-dos open
          </p>
        </div>

        <Card className={panelCard}>
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-lg font-bold">Today&apos;s schedule</CardTitle>
            <div className="flex gap-3 text-xs text-muted-foreground flex-wrap">
              {children.map((c) => (
                <span key={c.id} className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: c.color }}
                  />
                  {c.name}
                </span>
              ))}
            </div>
          </CardHeader>

          <CardContent>
            {todaysEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Nothing on the calendar for today yet.
              </p>
            ) : (
              <div className="flex flex-col">
                {todaysEvents.map((e) => {
                  const owner = resolveOwner(e.ownerType, e.ownerId, members, children);
                  return (
                    <div
                      key={e.id}
                      className="flex gap-4 py-3.5 border-t border-border first:border-t-0"
                    >
                      <div className="w-16 shrink-0 text-[13px] text-muted-foreground font-semibold pt-0.5">
                        {formatTime(e.time) || "All day"}
                      </div>
                      <div
                        className="w-1 rounded-full shrink-0"
                        style={{ background: owner.color }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-[15px] font-semibold">{e.title}</div>
                        <div className="text-[13px] text-muted-foreground mt-0.5">
                          {owner.name}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {upcoming.length > 0 && (
          <Card className={panelCard}>
            <CardHeader>
              <CardTitle className="text-lg font-bold">Family routines</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3.5">
              {upcoming.map((u) => (
                <Link
                  key={u.item.id}
                  href={u.href}
                  className="flex items-center gap-3 rounded-xl transition hover:bg-muted/60 -mx-2 px-2 py-1"
                >
                  <div
                    className="w-9 h-9 rounded-full font-heading font-bold text-sm text-white flex items-center justify-center shrink-0"
                    style={{ background: u.owner.color }}
                  >
                    {u.owner.initial}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold">
                      {u.owner.name} · {formatTime(u.item.time)} {u.item.title}
                    </div>
                    {u.item.note && (
                      <div className="text-xs text-muted-foreground">{u.item.note}</div>
                    )}
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Right column */}
      <div className="flex-[1_1_320px] lg:flex-[1_1_260px] xl:flex-[1_1_320px] min-w-[280px] lg:min-w-[240px] xl:min-w-[280px] flex flex-col gap-6">
        {dueSoon && (
          <div className="rounded-2xl p-6 bg-ink dark:bg-card dark:border dark:border-border">
            <div className="flex items-center gap-2.5 mb-2">
              <Heart className="size-5 fill-coral text-coral" />
              <span className="text-cream/90 dark:text-foreground font-semibold text-sm">
                {dueSoon.child.name}
              </span>
            </div>
            <div className="font-heading text-cream dark:text-foreground text-[32px] font-bold leading-tight">
              {dueSoon.info?.label}
            </div>
          </div>
        )}

        <Card className={panelCardSm}>
          <CardHeader>
            <CardTitle className="font-bold">Quick to-do</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createTodoAction} className="flex flex-col gap-2 mb-3">
              <div className="flex gap-2">
                <Input
                  name="label"
                  placeholder="Add a to-do..."
                  className="h-9 flex-1 min-w-0 rounded-lg"
                />
                <Button
                  type="submit"
                  size="icon"
                  aria-label="Add to-do"
                  className="size-9 shrink-0 rounded-full text-lg font-bold"
                >
                  +
                </Button>
              </div>
              <select
                name="owner"
                defaultValue="family"
                className="text-xs rounded-lg border border-border bg-card px-2.5 py-1.5 text-muted-foreground outline-none focus:border-primary"
              >
                <option value="family">Assign to: Whole family</option>
                {members.map((m) => (
                  <option key={m.id} value={`member:${m.id}`}>
                    Assign to: {m.name}
                  </option>
                ))}
                {children.map((c) => (
                  <option key={c.id} value={`child:${c.id}`}>
                    Assign to: {c.name}
                  </option>
                ))}
              </select>
            </form>

            <div className="flex flex-col gap-0.5 max-h-[340px] overflow-y-auto">
              {todaysTasks.length > 0 && (
                <>
                  <p className="px-1 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Due today
                  </p>
                  {todaysTasks.map((task) => {
                    const owner = resolveOwner(
                      task.ownerType,
                      task.ownerId,
                      members,
                      children,
                    );
                    return (
                      <TaskRow
                        key={task.key}
                        task={task}
                        ownerColor={owner.color}
                        ownerName={
                          owner.type === "family"
                            ? "Family"
                            : owner.name.split(" ")[0]
                        }
                      />
                    );
                  })}
                  <p className="px-1 pt-3 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Anytime
                  </p>
                </>
              )}

              {allTodos.length === 0 && (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  All clear. 🎉
                </p>
              )}
              {allTodos
                .filter((t) => !t.dueDate)
                .slice(0, 8)
                .map((t) => {
                const owner = resolveOwner(t.ownerType, t.ownerId, members, children);
                return (
                  <form
                    key={t.id}
                    action={toggleTodoAction}
                    className="flex items-center gap-3 py-2 px-1.5 rounded-lg"
                  >
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="done" value={String(t.done)} />
                    <TodoCheckbox done={t.done} size="md" />
                    {/* One line each: this is the quick list, and the full
                        wording is on the To-Dos page. */}
                    <span
                      title={t.label}
                      className={cn(
                        "min-w-0 flex-1 truncate text-sm",
                        t.done && "line-through text-muted-foreground",
                      )}
                    >
                      {t.label}
                    </span>
                    {/* First name only, and never wider than a third of the
                        row — the label is what people are reading. */}
                    <span
                      title={owner.name}
                      className="max-w-[33%] shrink-0 truncate rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{ background: owner.color + "22", color: owner.color }}
                    >
                      {owner.type === "family" ? "Family" : owner.name.split(" ")[0]}
                    </span>
                  </form>
                );
                })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
