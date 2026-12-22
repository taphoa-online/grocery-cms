import { MAX_TOTAL } from "./limits"
import type {
  AdminCategory,
  CategoryRow,
  CategoryTree,
  DisplayVisibility,
  LevelMove,
  ReorderBody,
  RootGroup,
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

/**
 * Id theo thứ tự của một cấp: `null` → các gốc; id gốc → các con của nó. Không có gốc đó (kể cả khi id là
 * của một danh mục con) → `null`.
 */
export function levelIds(
  tree: CategoryTree,
  parentId: number | null
): number[] | null {
  if (parentId === null) return tree.map((r) => r.id)
  const root = tree.find((r) => r.id === parentId)
  return root ? (root.children ?? []).map((c) => c.id) : null
}

/**
 * Thứ tự mới sau khi chuyển phần tử ở `from` tới `to` (dùng chung cho kéo thả, bàn phím, "Chuyển lên/xuống").
 * Chỉ số ngoài phạm vi → `null`. Không sửa mảng đầu vào.
 */
export function moveWithinLevel(
  ids: readonly number[],
  from: number,
  to: number
): number[] | null {
  const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < ids.length
  if (!inRange(from) || !inRange(to)) return null
  const next = [...ids]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/** `orderedIds` có đúng là một hoán vị của các id trong cấp không. */
function isPermutation(current: readonly number[], ordered: readonly number[]) {
  if (current.length !== ordered.length) return false
  const set = new Set(current)
  return (
    new Set(ordered).size === ordered.length &&
    ordered.every((id) => set.has(id))
  )
}

function reorder<T extends AdminCategory>(
  items: T[],
  orderedIds: number[]
): T[] {
  const byId = new Map(items.map((c) => [c.id, c]))
  return orderedIds.map((id, i) => ({ ...(byId.get(id) as T), sortOrder: i }))
}

/**
 * Cây mới với thứ tự mới của một cấp (cập nhật lạc quan). `orderedIds` lệch so với cấp đang có (thiếu, thừa,
 * trùng, cấp không tồn tại) → trả lại đúng cây cũ. Không sửa object đầu vào.
 */
export function applyLevelOrder(
  tree: CategoryTree,
  body: ReorderBody
): CategoryTree {
  const current = levelIds(tree, body.parentId)
  if (!current || !isPermutation(current, body.orderedIds)) return tree
  if (body.parentId === null) return reorder(tree, body.orderedIds)
  return tree.map((root) =>
    root.id === body.parentId
      ? { ...root, children: reorder(root.children ?? [], body.orderedIds) }
      : root
  )
}

/**
 * Dòng của bảng (kết quả flattenCategoryTree) → từng gốc kèm các dòng con đang hiện. Mỗi nhóm là một vùng
 * kéo: kéo gốc thì cả nhóm đi theo. Dòng con không có gốc đứng trước (đầu vào lỗi) thì bỏ qua.
 */
export function groupByRoot(rows: readonly CategoryRow[]): RootGroup[] {
  const groups: RootGroup[] = []
  for (const row of rows) {
    if (row.depth === 0) groups.push({ root: row, children: [] })
    else groups.at(-1)?.children.push(row)
  }
  return groups
}

/**
 * Chuyển phần tử ở `from` tới `to` trong một cấp: body cho `PUT /order` (đủ mọi id của cấp theo cây đang
 * hiển thị) và dữ liệu để đọc thông báo "Đã chuyển … lên vị trí n trong …". Không đổi gì (cùng vị trí), chỉ
 * số ngoài phạm vi hoặc không có cấp đó → `null`.
 */
export function planLevelMove(
  tree: CategoryTree,
  parentId: number | null,
  from: number,
  to: number
): LevelMove | null {
  const ids = levelIds(tree, parentId)
  if (!ids || from === to) return null
  const orderedIds = moveWithinLevel(ids, from, to)
  if (!orderedIds) return null
  const levelParent =
    parentId === null ? null : (tree.find((r) => r.id === parentId) ?? null)
  const level = levelParent ? (levelParent.children ?? []) : tree
  return {
    body: { parentId, orderedIds },
    moved: level[from],
    position: to + 1,
    direction: to < from ? "up" : "down",
    levelParent,
  }
}

/**
 * "Chuyển lên" / "Chuyển xuống" ở menu dòng: một bước trong cấp chứa danh mục `id`. Đã ở đầu (lên) hoặc cuối
 * (xuống), hoặc không tìm thấy → `null`.
 */
export function planStepMove(
  tree: CategoryTree,
  id: number,
  direction: "up" | "down"
): LevelMove | null {
  const found = findCategory(tree, id)
  if (!found) return null
  const parentId = found.parent?.id ?? null
  const from = (levelIds(tree, parentId) ?? []).indexOf(id)
  return planLevelMove(
    tree,
    parentId,
    from,
    direction === "up" ? from - 1 : from + 1
  )
}
