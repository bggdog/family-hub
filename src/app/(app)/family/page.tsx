import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { getFamilyData } from "@/lib/data";
import { birthdayInfo } from "@/lib/format";
import { createChildAction } from "../actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { panelCardSm } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const COLOR_OPTIONS = ["#E39AA8", "#E8B454", "#7CA185", "#6D93B8", "#B98FD1", "#F2785C"];

export default async function FamilyPage() {
  const session = await requireSession();
  const { family, members, children } = await getFamilyData(session.familyId);

  return (
    <div className="w-full max-w-[1100px] mx-auto px-6 sm:px-10 py-9 pb-16 flex flex-col gap-7">
      <div>
        <h1 className="font-heading text-[28px] font-bold">Family setup</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Add the people and little ones in your household, and invite co-parents
          or caregivers to see the shared calendar.
        </p>
      </div>

      <div className="flex flex-wrap gap-7">
        <div className="flex-[1_1_400px] min-w-[300px] flex flex-col gap-5">
          <Card className={panelCardSm}>
            <CardHeader>
              <CardTitle className="text-[17px] font-bold">
                Invite a caregiver
              </CardTitle>
              <CardDescription className="text-xs">
                Share this code — they enter it when they sign up and land right
                in your family.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between rounded-xl bg-warn-soft px-4 py-3">
                <span className="font-heading text-lg font-bold tracking-wide text-warn">
                  {family?.inviteCode}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className={panelCardSm}>
            <CardHeader>
              <CardTitle className="text-[17px] font-bold">Grown-ups</CardTitle>
              <CardDescription className="text-xs">
                Tap someone to set up their routine or to-do list.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              {members.map((m) => (
                <Link
                  key={m.id}
                  href={`/family/${m.id}`}
                  className="flex items-center gap-3.5 -mx-2 px-2 py-1.5 rounded-xl hover:bg-muted transition"
                >
                  <div
                    className="w-11 h-11 rounded-full font-heading font-bold text-base text-white flex items-center justify-center shrink-0"
                    style={{ background: m.color }}
                  >
                    {m.name[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="text-[14.5px] font-semibold">{m.name}</div>
                    <div className="text-[12.5px] text-muted-foreground">{m.role}</div>
                  </div>
                  {m.id === session.memberId && (
                    <Badge className="bg-good-soft text-good text-[11px] font-bold">
                      You
                    </Badge>
                  )}
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card className={panelCardSm}>
            <CardHeader>
              <CardTitle className="text-[17px] font-bold">Kids</CardTitle>
              <CardDescription className="text-xs">
                Tap a kid to set up their routine or to-do list.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              {children.length === 0 && (
                <p className="text-sm text-muted-foreground mb-2">
                  No children added yet.
                </p>
              )}
              {children.map((c) => {
                const info = birthdayInfo(c.birthday);
                return (
                  <Link
                    key={c.id}
                    href={`/kids/${c.id}`}
                    className="flex items-center gap-3.5 -mx-2 px-2 py-1.5 rounded-xl hover:bg-muted transition"
                  >
                    <div
                      className="w-11 h-11 rounded-full font-heading font-bold text-base text-white flex items-center justify-center shrink-0"
                      style={{ background: c.color }}
                    >
                      {c.name[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="text-[14.5px] font-semibold">{c.name}</div>
                      <div className="text-[12.5px] text-muted-foreground">
                        {info?.label ?? "No birthday set"}
                      </div>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        </div>

        <div className="flex-[1_1_340px] min-w-[300px]">
          <Card className={panelCardSm}>
            <CardHeader>
              <CardTitle className="text-[17px] font-bold">
                New child profile
              </CardTitle>
              <CardDescription className="text-xs">
                They&apos;ll get their own routine, to-do list, and color tag
                across the whole app.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={createChildAction} className="flex flex-col gap-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="child-name" className="text-xs font-semibold">
                    Name
                  </Label>
                  <Input
                    id="child-name"
                    name="name"
                    required
                    placeholder="e.g. Melania"
                    className="h-11 rounded-xl text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="child-birthday" className="text-xs font-semibold">
                    Birthday or due date
                  </Label>
                  <Input
                    id="child-birthday"
                    name="birthday"
                    type="date"
                    className="h-11 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <div className="text-xs font-semibold mb-2">Color tag</div>
                  <div className="flex gap-2.5 flex-wrap">
                    {COLOR_OPTIONS.map((hex, i) => (
                      <label key={hex}>
                        <input
                          type="radio"
                          name="color"
                          value={hex}
                          defaultChecked={i === 0}
                          className="peer sr-only"
                        />
                        <span
                          className="block w-8 h-8 rounded-full cursor-pointer ring-offset-2 ring-offset-card peer-checked:ring-2 ring-foreground"
                          style={{ background: hex }}
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="child-notes" className="text-xs font-semibold">
                    Notes (allergies, routines, etc.)
                  </Label>
                  <textarea
                    id="child-notes"
                    name="notes"
                    rows={3}
                    placeholder="e.g. peanut allergy, sleeps with &quot;Biscuit&quot; the bunny..."
                    className="w-full resize-y rounded-xl border border-border bg-transparent px-3.5 py-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </div>

                <Button type="submit" className="h-11 rounded-xl text-sm font-bold">
                  Create profile
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
