import { findCategory } from "./category-tree"
import { MAX_CHILDREN } from "./limits"
import type {
  ActionState,
  AdminCategory,
  CategoryRow,
  CategoryTree,
  DisabledReason,
  FormMode,
  ParentField,
  RowActions,
  TreeSummary,
} from "./types"

const enabled: ActionState = { enabled: true }
const disabled = (reason: DisabledReason): ActionState => ({
  enabled: false,
  reason,
})

/**
 * Mục menu `⋯` của một dòng: bật hay khoá kèm lý do (DESIGN.md 2.4). `levelSize` = số danh mục trong
 * cấp chứa dòng (số gốc, hoặc số con của cha).
 */
export function rowActions(
  row: CategoryRow,
  levelSize: number,
  summary: TreeSummary,
  maxChildren: number = MAX_CHILDREN
): RowActions {
  const isRoot = row.depth === 0
  const only = levelSize <= 1

  let addChild: ActionState | null = null
  if (isRoot) {
    if (row.childCount >= maxChildren) addChild = disabled("parentFull")
    else if (summary.atTotalLimit) addChild = disabled("totalLimit")
    else addChild = enabled
  }

  return {
    edit: enabled,
    addChild,
    moveUp: only
      ? disabled("onlyInLevel")
      : row.isFirst
        ? disabled("firstInLevel")
        : enabled,
    moveDown: only
      ? disabled("onlyInLevel")
      : row.isLast
        ? disabled("lastInLevel")
        : enabled,
    toggleVisibility: { enabled: true, next: !row.category.visible },
    remove: isRoot && row.childCount > 0 ? disabled("hasChildren") : enabled,
  }
}

/**
 * Ô "Danh mục cha": chỉ danh mục gốc mới làm cha được. Gốc đã đủ `maxChildren` con thì khoá — trừ cha
 * hiện tại của danh mục đang sửa (giữ nguyên cha không làm tăng số con). Khi sửa: không có chính nó;
 * danh mục đang có con thì cả trường khoá (không thể thành con của ai — cây chỉ 2 cấp).
 */
export function parentOptions(
  tree: CategoryTree,
  mode: FormMode,
  maxChildren: number = MAX_CHILDREN
): ParentField {
  let currentParentId: number | null = null
  if (mode.kind === "edit") {
    const found = findCategory(tree, mode.id)
    const childCount = found?.category.children?.length ?? 0
    if (found && found.parent === null && childCount > 0)
      return { locked: true, reason: "hasChildren", childCount }
    currentParentId = found?.parent?.id ?? null
  }

  const options = tree
    .filter((root) => !(mode.kind === "edit" && root.id === mode.id))
    .map((root) => {
      const childCount = root.children?.length ?? 0
      const full = childCount >= maxChildren && root.id !== currentParentId
      return {
        id: root.id,
        name: root.name,
        childCount,
        state: full ? disabled("parentFull") : enabled,
      }
    })
  return { locked: false, options }
}

/**
 * Có hỏi xác nhận trước khi ẩn không (DESIGN.md 2.6): chỉ khi ẩn một danh mục **gốc đang hiện** còn danh mục
 * con đang hiện — các con đó cũng sẽ không hiện với khách. Ẩn con, hiện lại, hoặc gốc đã ẩn → không hỏi.
 */
export function needsHideConfirmation(
  category: AdminCategory,
  nextVisible: boolean
): { confirm: false } | { confirm: true; visibleChildCount: number } {
  if (nextVisible || !category.visible || category.parentId !== null)
    return { confirm: false }
  const visibleChildCount = (category.children ?? []).filter(
    (c) => c.visible
  ).length
  return visibleChildCount > 0
    ? { confirm: true, visibleChildCount }
    : { confirm: false }
}
