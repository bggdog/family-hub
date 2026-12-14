"use server";

import { db } from "@/db";
import { families, members } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import {
  createSession,
  hashPassword,
  verifyPassword,
  clearSession,
  requireSession,
} from "@/lib/auth";
import { generateInviteCode } from "@/lib/data";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const PALETTE = ["#6D93B8", "#F2785C", "#7CA185", "#E8B454", "#B98FD1"];

export async function signupAction(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const familyName = String(formData.get("familyName") || "").trim();
  const inviteCode = String(formData.get("inviteCode") || "").trim().toUpperCase();

  if (!name || !email || !password) {
    redirect("/signup?error=" + encodeURIComponent("Please fill in your name, email, and password."));
  }
  if (password.length < 8) {
    redirect("/signup?error=" + encodeURIComponent("Password must be at least 8 characters."));
  }

  const [existing] = await db.select().from(members).where(eq(members.email, email));
  if (existing) {
    redirect("/signup?error=" + encodeURIComponent("An account with that email already exists."));
  }

  let familyId: string;

  if (inviteCode) {
    const [family] = await db.select().from(families).where(eq(families.inviteCode, inviteCode));
    if (!family) {
      redirect("/signup?error=" + encodeURIComponent("That invite code wasn't found. Double-check it with your family."));
    }
    familyId = family!.id;
  } else {
    if (!familyName) {
      redirect("/signup?error=" + encodeURIComponent("Give your family a name, or enter an invite code to join one."));
    }
    const [family] = await db
      .insert(families)
      .values({ name: familyName, inviteCode: generateInviteCode() })
      .returning();
    familyId = family.id;
  }

  const existingCount = await db.select().from(members).where(eq(members.familyId, familyId));
  const color = PALETTE[existingCount.length % PALETTE.length];

  const passwordHash = await hashPassword(password);
  const [member] = await db
    .insert(members)
    .values({ familyId, name, email, passwordHash, color })
    .returning();

  await createSession({ memberId: member.id, familyId });
  redirect("/today");
}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    redirect("/login?error=" + encodeURIComponent("Enter your email and password."));
  }

  const [member] = await db.select().from(members).where(eq(members.email, email));
  if (!member) {
    redirect("/login?error=" + encodeURIComponent("No account found with that email."));
  }

  const ok = await verifyPassword(password, member!.passwordHash);
  if (!ok) {
    redirect("/login?error=" + encodeURIComponent("Incorrect password."));
  }

  await createSession({ memberId: member!.id, familyId: member!.familyId });
  redirect("/today");
}

/**
 * Switches the session to another member of the same family.
 *
 * There is no password step: this is a shared household device, and the point
 * is for whoever picks up the iPad to see their own lists. The switch is still
 * confined to the signed-in family, so a stray id cannot reach someone else's
 * household.
 */
export async function switchMemberAction(formData: FormData) {
  const session = await requireSession();
  const memberId = String(formData.get("memberId") || "");
  if (!memberId || memberId === session.memberId) return;

  const [member] = await db
    .select({ id: members.id, familyId: members.familyId })
    .from(members)
    .where(and(eq(members.id, memberId), eq(members.familyId, session.familyId)));

  if (!member) return;

  await createSession({ memberId: member.id, familyId: member.familyId });

  revalidatePath("/", "layout");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}
