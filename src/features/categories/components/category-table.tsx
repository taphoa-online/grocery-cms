import { useMemo, useState } from "react"

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { t } from "@/locales"

import { rowActions } from "../lib/category-actions"
import { flattenCategoryTree, groupByRoot } from "../lib/category-tree"
import type {
  CategoryRow as Row,
  CategoryTree,
  RootGroup,
  TreeSummary,
} from "../lib/types"
import { CategoryRow, HANDLE_COLUMN } from "./category-row"
import type { RowActionHandlers } from "./row-actions-menu"
import { ReorderProvider, useSortableRow } from "./sortable-level"

/** Những gì mọi dòng cần, truyền nguyên xuống nhóm và dòng con. */
type RowContext = {
  now: Date
  summary: TreeSummary
  handlers: RowActionHandlers
  flashId: number | null
  activeId: number | null
  onFlashEnd: () => void
  onToggleExpanded: (id: number) => void
}

function rowProps(row: Row, levelSize: number, context: RowContext) {
  return {
    row,
    now: context.now,
    actions: rowActions(row, levelSize, context.summary),
    handlers: context.handlers,
    flash: row.category.id === context.flashId,
    active: row.category.id === context.activeId,
    onFlashEnd: context.onFlashEnd,
    onToggleExpanded: context.onToggleExpanded,
    dragDisabled: levelSize <= 1,
  }
}

/** Dòng con: chính dòng (`tr`) là phần tử kéo trong cấp con của gốc. */
function ChildRow({
  row,
  levelSize,
  context,
}: {
  row: Row
  levelSize: number
  context: RowContext
}) {
  const { ref, handleRef, isDragging } = useSortableRow({
    id: row.category.id,
    index: row.index,
    levelParentId: row.levelParentId,
    name: row.category.name,
    disabled: levelSize <= 1,
  })
  return (
    <CategoryRow
      {...rowProps(row, levelSize, context)}
      rowRef={ref}
      handleRef={handleRef}
      dragging={isDragging}
    />
  )
}

/** Một gốc và các con của nó trong một `tbody`: kéo gốc thì cả nhóm đi theo. */
function RootRows({
  group,
  rootCount,
  context,
}: {
  group: RootGroup
  rootCount: number
  context: RowContext
}) {
  const { root, children } = group
  const { ref, handleRef, isDragging } = useSortableRow({
    id: root.category.id,
    index: root.index,
    levelParentId: null,
    name: root.category.name,
    disabled: rootCount <= 1,
  })
  return (
    <TableBody ref={ref} className={isDragging ? "opacity-60" : undefined}>
      <CategoryRow
        {...rowProps(root, rootCount, context)}
        handleRef={handleRef}
        dragging={false}
      />
      {children.map((child) => (
        <ChildRow
          key={child.category.id}
          row={child}
          levelSize={root.childCount}
          context={context}
        />
      ))}
    </TableBody>
  )
}

/**
 * Bảng cây danh mục. Trạng thái thu gọn chỉ giữ trong phiên xem (mặc định mở hết, không lưu — spec Q6).
 * Kéo thả chỉ trong cùng cấp; thả xong báo `(levelParentId, from, to)` qua `onReorder`.
 */
export function CategoryTable({
  tree,
  summary,
  handlers,
  flashId,
  activeId,
  onFlashEnd,
  onReorder,
}: {
  tree: CategoryTree
  summary: TreeSummary
  handlers: RowActionHandlers
  flashId: number | null
  activeId: number | null
  onFlashEnd: () => void
  onReorder: (levelParentId: number | null, from: number, to: number) => void
}) {
  const [collapsed, setCollapsed] = useState<ReadonlySet<number>>(new Set())
  const groups = useMemo(
    () => groupByRoot(flattenCategoryTree(tree, collapsed)),
    [tree, collapsed]
  )

  const context: RowContext = {
    // Mốc "hôm nay" cho cột cập nhật; tính lại mỗi lần vẽ (dữ liệu tải lại thì mốc cũng mới).
    now: new Date(),
    summary,
    handlers,
    flashId,
    activeId,
    onFlashEnd,
    onToggleExpanded: (id) =>
      setCollapsed((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      }),
  }

  return (
    <ReorderProvider onReorder={onReorder}>
      <Table aria-label={t.categories.tableLabel}>
        <TableHeader>
          <TableRow className="border-t-0 hover:bg-transparent">
            <TableHead className={HANDLE_COLUMN}>
              <span className="sr-only">{t.categories.columns.order}</span>
            </TableHead>
            <TableHead>{t.categories.columns.name}</TableHead>
            <TableHead className="hidden md:table-cell">
              {t.categories.columns.slug}
            </TableHead>
            <TableHead>{t.categories.columns.visibility}</TableHead>
            <TableHead className="hidden text-right md:table-cell">
              {t.categories.columns.updatedAt}
            </TableHead>
            <TableHead className="w-12">
              <span className="sr-only">{t.categories.columns.actions}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        {groups.map((group) => (
          <RootRows
            key={group.root.category.id}
            group={group}
            rootCount={tree.length}
            context={context}
          />
        ))}
      </Table>
    </ReorderProvider>
  )
}
