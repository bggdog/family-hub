import { requireSession } from "@/lib/auth";
import { getFamilyData } from "@/lib/data";
import NavBar from "@/components/NavBar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const { family, members } = await getFamilyData(session.familyId);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <NavBar
        familyName={family?.name ?? "Your Family"}
        members={members}
        currentMemberId={session.memberId}
      />
      <div className="flex-1 w-full">{children}</div>
    </div>
  );
}
