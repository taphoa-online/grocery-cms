import type { CategoryTree } from "@/features/categories/lib/types"

import type { ProductVisibility } from "./types"

/** Danh mục → tên của danh mục đang ẩn làm khách không thấy hàng bên trong (`null` = khách thấy được). */
export type CategoryIndex = ReadonlyMap<number, { hiddenBy: string | null }>

export function buildCategoryIndex(tree: CategoryTree): CategoryIndex {
  const index = new Map<number, { hiddenBy: string | null }>()
  for (const root of tree) {
    const rootHidden = root.visible ? null : root.name
    index.set(root.id, { hiddenBy: rootHidden })
    for (const child of root.children ?? [])
      index.set(child.id, {
        hiddenBy: rootHidden ?? (child.visible ? null : child.name),
      })
  }
  return index
}

/**
 * Trạng thái khách thấy (spec FR-004). Chưa có cây danh mục (`null`) hoặc không thấy danh mục → chỉ theo trạng
 * thái của chính sản phẩm.
 */
export function productVisibility(
  product: { visible: boolean; categoryId: number },
  index: CategoryIndex | null
): { status: ProductVisibility; hiddenBy: string | null } {
  if (!product.visible) return { status: "hidden", hiddenBy: null }
  const hiddenBy = index?.get(product.categoryId)?.hiddenBy ?? null
  return hiddenBy === null
    ? { status: "visible", hiddenBy: null }
    : { status: "hidden-by-category", hiddenBy }
}

export type CategoryOption = {
  id: number
  name: string
  depth: 0 | 1
  /** Danh mục này tự ẩn, hoặc cha nó ẩn. */
  hidden: boolean
}

/** Cây → lựa chọn theo đúng thứ tự cây: gốc rồi tới các con. */
export function categoryOptions(tree: CategoryTree): CategoryOption[] {
  return tree.flatMap((root) => [
    { id: root.id, name: root.name, depth: 0 as const, hidden: !root.visible },
    ...(root.children ?? []).map((child) => ({
      id: child.id,
      name: child.name,
      depth: 1 as const,
      hidden: !root.visible || !child.visible,
    })),
  ])
}

/** "1–20 trong 57": vị trí dòng đầu, dòng cuối của trang. */
export function pageRange(
  page: number,
  size: number,
  itemCount: number
): { from: number; to: number } {
  if (itemCount <= 0) return { from: 0, to: 0 }
  const from = (page - 1) * size + 1
  return { from, to: from + itemCount - 1 }
}
