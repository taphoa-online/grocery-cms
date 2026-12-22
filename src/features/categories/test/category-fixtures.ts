import type { AdminCategory } from "../lib/types"

/** Dựng AdminCategory cho test: chỉ cần ghi trường khác mặc định. */
export function makeCategory(
  partial: Partial<AdminCategory> & { id: number }
): AdminCategory {
  return {
    parentId: null,
    name: `Category ${partial.id}`,
    slug: `category-${partial.id}`,
    description: null,
    visible: true,
    sortOrder: 0,
    version: 0,
    createdAt: "2026-12-01T02:00:00Z",
    updatedAt: "2026-12-01T02:00:00Z",
    children: [],
    ...partial,
  }
}

/** Gốc kèm danh sách con (tự điền parentId, sortOrder). */
export function makeRoot(
  root: Partial<AdminCategory> & { id: number },
  children: Array<Partial<AdminCategory> & { id: number }> = []
): AdminCategory {
  return makeCategory({
    ...root,
    children: children.map((c, i) =>
      makeCategory({ sortOrder: i, ...c, parentId: root.id })
    ),
  })
}
