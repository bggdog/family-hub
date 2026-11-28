import "server-only";
import { db } from "@/db";
import { families, members, children } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function getFamilyData(familyId: string) {
  const [family] = await db.select().from(families).where(eq(families.id, familyId));
  const memberList = await db.select().from(members).where(eq(members.familyId, familyId));
  const childList = await db
    .select()
    .from(children)
    .where(eq(children.familyId, familyId))
    .orderBy(children.sortOrder);

  return { family, members: memberList, children: childList };
}

export type Owner = {
  id: string | null;
  type: "family" | "member" | "child";
  name: string;
  color: string;
  initial: string;
};

export function resolveOwner(
  ownerType: "family" | "member" | "child",
  ownerId: string | null,
  memberList: { id: string; name: string; color: string }[],
  childList: { id: string; name: string; color: string }[]
): Owner {
  if (ownerType === "family" || !ownerId) {
    return { id: null, type: "family", name: "Whole family", color: "#6D93B8", initial: "🏡" };
  }
  if (ownerType === "member") {
    const m = memberList.find((x) => x.id === ownerId);
    return m
      ? { id: m.id, type: "member", name: m.name, color: m.color, initial: m.name[0]?.toUpperCase() ?? "?" }
      : { id: null, type: "family", name: "Whole family", color: "#6D93B8", initial: "🏡" };
  }
  const c = childList.find((x) => x.id === ownerId);
  return c
    ? { id: c.id, type: "child", name: c.name, color: c.color, initial: c.name[0]?.toUpperCase() ?? "?" }
    : { id: null, type: "family", name: "Whole family", color: "#6D93B8", initial: "🏡" };
}

export function generateInviteCode() {
  const words = ["MAPLE", "ROBIN", "CEDAR", "BRAVE", "COZY", "SUNNY", "GENTLE", "GOLDEN"];
  const word = words[Math.floor(Math.random() * words.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${word}-${num}`;
}
