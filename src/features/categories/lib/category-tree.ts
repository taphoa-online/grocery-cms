import { MAX_TOTAL } from "./limits"
import type {
  AdminCategory,
  CategoryRow,
  CategoryTree,
  DisplayVisibility,
  TreeSummary,
} from "./types"

/**
 * Trạng thái khách thấy (data-model.md mục 6): tự ẩn → `hidden`; tự hiện nhưng cha ẩn →
 * `hidden-by-parent`; còn lại → `visible`.
 */
export function effectiveVisibility(
  category: AdminCategory,
  parent: AdminCategory | null
): DisplayVisibility {
  if (!category.visible) return "hidden"
  if (parent && !parent.visible) return "hidden-by-parent"
  return "visible"
}

/**
 * Cây 2 cấp → các dòng của bảng theo đúng thứ tự API trả (đã sắp theo `sortOrder`).
 * Gốc có id trong `collapsed` thì không ra dòng con; id không có trong `collapsed` coi là đang mở.
 */
export function flattenCategoryTree(
  tree: CategoryTree,
  collapsed: ReadonlySet<number>
): CategoryRow[] {
  const rows: CategoryRow[] = []
  tree.forEach((root, i) => {
    const children = root.children ?? []
    const expanded = !collapsed.has(root.id)
    rows.push({
      category: root,
      depth: 0,
      parent: null,
      levelParentId: null,
      index: i,
      isFirst: i === 0,
      isLast: i === tree.length - 1,
      childCount: children.length,
      expanded,
      visibility: effectiveVisibility(root, null),
    })
    if (!expanded) return
    children.forEach((child, j) => {
      rows.push({
        category: child,
        depth: 1,
        parent: root,
        levelParentId: root.id,
        index: j,
        isFirst: j === 0,
        isLast: j === children.length - 1,
        childCount: 0,
        expanded: false,
        visibility: effectiveVisibility(child, root),
      })
    })
  })
  return rows
}

/** Tìm danh mục theo id ở cả 2 cấp, kèm cha (null nếu là gốc). Không thấy → `null`. */
export function findCategory(
  tree: CategoryTree,
  id: number
): { category: AdminCategory; parent: AdminCategory | null } | null {
  for (const root of tree) {
    if (root.id === id) return { category: root, parent: null }
    const child = (root.children ?? []).find((c) => c.id === id)
    if (child) return { category: child, parent: root }
  }
  return null
}

/**
 * Tóm tắt đầu trang (FR-004, FR-015): tổng số (cả con), số tự ẩn (theo trạng thái của chính nó,
 * không tính "ẩn theo cha"), đã chạm giới hạn toàn hệ thống chưa.
 */
export function summarizeTree(
  tree: CategoryTree,
  maxTotal: number = MAX_TOTAL
): TreeSummary {
  let total = 0
  let hidden = 0
  const count = (c: AdminCategory) => {
    total += 1
    if (!c.visible) hidden += 1
  }
  for (const root of tree) {
    count(root)
    for (const child of root.children ?? []) count(child)
  }
  return { total, hidden, atTotalLimit: total >= maxTotal }
}
