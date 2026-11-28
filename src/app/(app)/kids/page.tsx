import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { getFamilyData } from "@/lib/data";

export default async function KidsIndexPage() {
  const session = await requireSession();
  const { children } = await getFamilyData(session.familyId);

  if (children.length > 0) {
    redirect(`/kids/${children[0].id}`);
  }

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-16 text-center">
      <div className="text-4xl mb-4">👶</div>
      <h1 className="font-heading text-2xl font-bold mb-2">No kid profiles yet</h1>
      <p className="text-ink-soft text-sm mb-6">
        Add your first child&apos;s profile to start building their routine and to-do list.
      </p>
      <Link
        href="/family"
        className="inline-block rounded-xl bg-coral text-white font-bold text-sm px-6 py-3"
      >
        Add a child in Family settings
      </Link>
    </div>
  );
}
