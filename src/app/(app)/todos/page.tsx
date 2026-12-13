import { db } from "@/db";
import { todos } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { getFamilyData } from "@/lib/data";
import { createTodoAction, toggleTodoAction, deleteTodoAction } from "../actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { panelCardSm } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TodoCheckbox } from "@/components/todo-checkbox";
import { cn } from "@/lib/utils";

export default async function TodosPage() {
  const session = await requireSession();
  const { members, children } = await getFamilyData(session.familyId);

  const allTodos = await db
    .select()
    .from(todos)
    .where(eq(todos.familyId, session.familyId))
    .orderBy(asc(todos.done));

  type Group = {
    key: string;
    owner: string;
    label: string;
    color: string;
    initial: string;
    items: typeof allTodos;
  };

  const groups: Group[] = [
    { key: "family", owner: "family", label: "Household", color: "#6D93B8", initial: "🏡", items: [] },
    ...members.map((m) => ({
      key: `member:${m.id}`,
      owner: `member:${m.id}`,
      label: `${m.name}'s list`,
      color: m.color,
      initial: m.name[0]?.toUpperCase() ?? "?",
      items: [] as typeof allTodos,
    })),
    ...children.map((c) => ({
      key: `child:${c.id}`,
      owner: `child:${c.id}`,
      label: `${c.name}'s list`,
      color: c.color,
      initial: c.name[0]?.toUpperCase() ?? "?",
      items: [] as typeof allTodos,
    })),
  ];

  for (const t of allTodos) {
    const key = t.ownerType === "family" ? "family" : `${t.ownerType}:${t.ownerId}`;
    const group = groups.find((g) => g.key === key);
    if (group) group.items.push(t);
  }

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-16">
      <h1 className="font-heading text-[28px] font-bold mb-1">To-do lists</h1>
      <p className="text-sm text-muted-foreground mb-7">
        Every list, by who it&apos;s for — add something to the household list or
        straight to a family member or kid.
      </p>

      <div className="flex flex-wrap gap-6">
        {groups.map((g) => (
          <Card
            key={g.key}
            className={cn(panelCardSm, "flex-[1_1_280px] min-w-[260px]")}
          >
            <CardHeader className="flex items-center gap-2.5">
              <div
                className="w-[30px] h-[30px] rounded-full font-heading font-bold text-xs text-white flex items-center justify-center shrink-0"
                style={{ background: g.color }}
              >
                {g.initial}
              </div>
              <CardTitle className="flex-1 font-bold">{g.label}</CardTitle>
              <div className="text-xs text-muted-foreground font-semibold">
                {g.items.filter((t) => t.done).length}/{g.items.length}
              </div>
            </CardHeader>

            <CardContent>
              <div className="flex flex-col gap-0.5 mb-3">
                {g.items.length === 0 && (
                  <p className="text-[13px] text-muted-foreground py-2">
                    Nothing here yet.
                  </p>
                )}
                {g.items.map((t) => (
                  <div key={t.id} className="flex items-center gap-2.5 py-1.5 group">
                    <form
                      action={toggleTodoAction}
                      className="flex items-center gap-2.5 flex-1 min-w-0"
                    >
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="done" value={String(t.done)} />
                      <TodoCheckbox done={t.done} color={g.color} />
                      <span
                        className={cn(
                          "text-[13.5px] flex-1 truncate",
                          t.done && "line-through text-muted-foreground",
                        )}
                      >
                        {t.label}
                      </span>
                    </form>
                    <form action={deleteTodoAction}>
                      <input type="hidden" name="id" value={t.id} />
                      <Button
                        type="submit"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Delete"
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary"
                      >
                        ✕
                      </Button>
                    </form>
                  </div>
                ))}
              </div>

              <form
                action={createTodoAction}
                className="flex gap-2 pt-3 border-t border-border"
              >
                <input type="hidden" name="owner" value={g.owner} />
                <Input
                  name="label"
                  placeholder="+ Add item"
                  className="h-9 flex-1 min-w-0 rounded-lg text-[13px]"
                />
                <Button
                  type="submit"
                  className="h-9 rounded-lg px-3 text-xs font-bold text-white"
                  style={{ background: g.color }}
                >
                  Add
                </Button>
              </form>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
