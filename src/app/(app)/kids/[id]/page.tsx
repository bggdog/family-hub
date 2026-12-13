import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { routineItems, todos } from "@/db/schema";
import { and, asc, eq } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { getFamilyData } from "@/lib/data";
import { formatTime, birthdayInfo } from "@/lib/format";
import {
  createRoutineItemAction,
  deleteRoutineItemAction,
  createTodoAction,
  toggleTodoAction,
} from "../../actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { panelCard, panelCardSm } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TodoCheckbox } from "@/components/todo-checkbox";
import { cn } from "@/lib/utils";

export default async function ChildPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { id } = await params;
  const { members, children: allChildren } = await getFamilyData(session.familyId);

  const child = allChildren.find((c) => c.id === id);
  if (!child) notFound();

  const routine = await db
    .select()
    .from(routineItems)
    .where(and(eq(routineItems.ownerType, "child"), eq(routineItems.ownerId, id)))
    .orderBy(asc(routineItems.sortOrder));

  const childTodos = await db
    .select()
    .from(todos)
    .where(
      and(
        eq(todos.familyId, session.familyId),
        eq(todos.ownerType, "child"),
        eq(todos.ownerId, id),
      ),
    )
    .orderBy(asc(todos.done));

  const info = birthdayInfo(child.birthday);

  const ownerOptions = [
    ...allChildren.map((c) => ({ value: `child:${c.id}`, label: c.name })),
    ...members.map((m) => ({ value: `member:${m.id}`, label: m.name })),
  ];

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-16">
      <div className="flex gap-2.5 mb-6 flex-wrap">
        {allChildren.map((c) => (
          <Link
            key={c.id}
            href={`/kids/${c.id}`}
            className={cn(
              "px-4 py-2 rounded-full font-bold text-[13px] border-2 transition",
              c.id === child.id
                ? "text-white border-transparent"
                : "bg-card border-border text-foreground hover:bg-muted",
            )}
            style={c.id === child.id ? { background: c.color } : undefined}
          >
            {c.name}
          </Link>
        ))}
        <Link
          href="/family"
          className="px-4 py-2 rounded-full font-bold text-[13px] border-2 border-border bg-card text-muted-foreground transition hover:bg-muted"
        >
          + Add a child
        </Link>
      </div>

      <div className="flex flex-wrap gap-7">
        <div className="flex-[999_1_640px] lg:flex-[999_1_420px] xl:flex-[999_1_640px] min-w-0 flex flex-col gap-6">
          <Card className={cn(panelCard, "flex-row items-center gap-5 flex-wrap")}>
            <CardContent className="flex w-full items-center gap-5 flex-wrap">
              <div
                className="w-[72px] h-[72px] rounded-full font-heading font-bold text-[26px] text-white flex items-center justify-center shrink-0"
                style={{ background: child.color }}
              >
                {child.name[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-[200px]">
                <div className="font-heading text-2xl font-bold">{child.name}</div>
                <div className="text-[13px] text-muted-foreground mt-0.5">
                  {info?.label ?? "No birthday set"}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={panelCard}>
            <CardHeader>
              <CardTitle className="text-lg font-bold">Daily routine</CardTitle>
            </CardHeader>
            <CardContent>
              {routine.length === 0 && (
                <p className="text-sm text-muted-foreground mb-4">
                  No routine steps yet — add the first one below.
                </p>
              )}
              <div className="flex flex-col mb-5">
                {routine.map((r) => (
                  <div
                    key={r.id}
                    className="flex gap-4 py-3 border-t border-border first:border-t-0 items-start"
                  >
                    <div className="w-14 shrink-0 text-[13px] text-muted-foreground font-semibold">
                      {formatTime(r.time)}
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-warn-soft flex items-center justify-center text-base shrink-0">
                      {r.icon}
                    </div>
                    <div className="flex-1">
                      <div className="text-[14.5px] font-semibold">{r.title}</div>
                      {r.note && (
                        <div className="text-xs text-muted-foreground mt-0.5">{r.note}</div>
                      )}
                    </div>
                    <form action={deleteRoutineItemAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <Button
                        type="submit"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Remove step"
                        className="text-muted-foreground hover:text-primary"
                      >
                        ✕
                      </Button>
                    </form>
                  </div>
                ))}
              </div>

              <form
                action={createRoutineItemAction}
                className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-border"
              >
                <select
                  name="owner"
                  defaultValue={`child:${child.id}`}
                  className="col-span-2 sm:col-span-4 h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-primary"
                >
                  {ownerOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      Assign to: {o.label}
                    </option>
                  ))}
                </select>
                <Input name="time" type="time" required className="col-span-1 h-10 rounded-lg text-sm" />
                <Input
                  name="icon"
                  placeholder="🛁"
                  maxLength={2}
                  className="col-span-1 h-10 rounded-lg text-center text-sm"
                />
                <Input
                  name="title"
                  placeholder="Step (e.g. Bath time)"
                  required
                  className="col-span-2 sm:col-span-1 h-10 rounded-lg text-sm"
                />
                <Input
                  name="note"
                  placeholder="Note (optional)"
                  className="col-span-2 sm:col-span-1 h-10 rounded-lg text-sm"
                />
                <Button
                  type="submit"
                  className="col-span-2 sm:col-span-4 mt-1 h-10 rounded-lg bg-warn-soft text-sm font-bold text-warn hover:bg-warn-soft/70"
                >
                  + Add routine step
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="flex-[1_1_300px] lg:flex-[1_1_260px] xl:flex-[1_1_300px] min-w-[280px] lg:min-w-[240px] xl:min-w-[280px] flex flex-col gap-6">
          <Card className={panelCardSm}>
            <CardHeader>
              <CardTitle className="font-bold">{child.name}&apos;s to-do list</CardTitle>
            </CardHeader>
            <CardContent>
              <form action={createTodoAction} className="flex flex-col gap-2 mb-3">
                <div className="flex gap-2">
                  <Input
                    name="label"
                    placeholder="Add a to-do..."
                    className="h-9 flex-1 min-w-0 rounded-lg text-sm"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    aria-label="Add to-do"
                    className="size-9 shrink-0 rounded-full text-lg font-bold text-white"
                    style={{ background: child.color }}
                  >
                    +
                  </Button>
                </div>
                <select
                  name="owner"
                  defaultValue={`child:${child.id}`}
                  className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground outline-none focus:border-primary"
                >
                  {ownerOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      Assign to: {o.label}
                    </option>
                  ))}
                </select>
              </form>
              <div className="flex flex-col gap-0.5">
                {childTodos.length === 0 && (
                  <p className="text-sm text-muted-foreground py-3 text-center">
                    Nothing on the list.
                  </p>
                )}
                {childTodos.map((t) => (
                  <form
                    key={t.id}
                    action={toggleTodoAction}
                    className="flex items-center gap-3 py-2 px-1"
                  >
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="done" value={String(t.done)} />
                    <TodoCheckbox done={t.done} color={child.color} />
                    <span
                      className={cn(
                        "text-[13.5px] flex-1",
                        t.done && "line-through text-muted-foreground",
                      )}
                    >
                      {t.label}
                    </span>
                  </form>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className={panelCardSm}>
            <CardHeader>
              <CardTitle className="font-bold">Good to know</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[13.5px] whitespace-pre-line text-foreground/80">
                {child.notes ||
                  "Nothing noted yet — add allergies, favorite comfort items, or anything else in Family settings."}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
