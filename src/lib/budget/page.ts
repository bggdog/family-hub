import "server-only";
import { requireSession } from "@/lib/auth";
import { getFamilyData } from "@/lib/data";
import { loadWeekPageData, type WeekPageData } from "./week-data";

export type BudgetSearchParams = {
  week?: string;
  person?: string;
  category?: string;
};

/**
 * Everything the three budget screens need: the signed-in member, the
 * family's members, and the week being viewed.
 */
export async function loadBudgetPage(
  searchParams: BudgetSearchParams,
): Promise<{ currentMemberId: string; data: WeekPageData }> {
  const session = await requireSession();
  const { members } = await getFamilyData(session.familyId);

  const data = await loadWeekPageData({
    familyId: session.familyId,
    members: members.map((m) => ({ id: m.id, name: m.name, color: m.color })),
    week: searchParams.week,
    person: searchParams.person,
  });

  return { currentMemberId: session.memberId, data };
}
