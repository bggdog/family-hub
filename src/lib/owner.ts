export type OwnerType = "family" | "member" | "child";

export function parseOwner(raw: string): { ownerType: OwnerType; ownerId: string | null } {
  if (!raw || raw === "family") return { ownerType: "family", ownerId: null };
  const [type, id] = raw.split(":");
  if (type === "member" || type === "child") {
    return { ownerType: type, ownerId: id };
  }
  return { ownerType: "family", ownerId: null };
}
