/*
 * Mỗi cấp của cây là một nhóm kéo thả riêng: "root" cho các gốc, "child-<rootId>" cho các con của một gốc.
 * Nhóm cũng là `type`/`accept` nên không thả được sang cấp khác (research R1).
 */

const ROOT_GROUP = "root"
const CHILD_GROUP = /^child-(\d+)$/

/** Cấp (`levelParentId`) → tên nhóm kéo thả. */
export function sortGroupId(levelParentId: number | null): string {
  return levelParentId === null ? ROOT_GROUP : `child-${levelParentId}`
}

/** Tên nhóm → cấp; nhóm lạ (không do sortGroupId tạo) → `undefined`. */
export function parseSortGroupId(
  group: string | number | null | undefined
): number | null | undefined {
  if (group === ROOT_GROUP) return null
  if (typeof group !== "string") return undefined
  const match = CHILD_GROUP.exec(group)
  return match ? Number(match[1]) : undefined
}
