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
import { flattenCategoryTree } from "../lib/category-tree"
import type { CategoryTree, TreeSummary } from "../lib/types"
import { CategoryRow } from "./category-row"
import type { RowActionHandlers } from "./row-actions-menu"

/**
 * Bảng cây danh mục. Trạng thái thu gọn chỉ giữ trong phiên xem (mặc định mở hết, không lưu — spec Q6).
 */
export function CategoryTable({
  tree,
  summary,
  handlers,
  flashId,
  activeId,
  onFlashEnd,
}: {
  tree: CategoryTree
  summary: TreeSummary
  handlers: RowActionHandlers
  flashId: number | null
  activeId: number | null
  onFlashEnd: () => void
}) {
  const [collapsed, setCollapsed] = useState<ReadonlySet<number>>(new Set())
  const rows = useMemo(
    () => flattenCategoryTree(tree, collapsed),
    [tree, collapsed]
  )
  // Mốc "hôm nay" cho cột cập nhật; tính lại mỗi lần vẽ (dữ liệu tải lại thì mốc cũng mới).
  const now = new Date()

  const toggle = (id: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <Table aria-label={t.categories.tableLabel}>
      <TableHeader>
        <TableRow className="border-t-0 hover:bg-transparent">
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
      <TableBody>
        {rows.map((row) => {
          const levelSize =
            row.parent === null ? tree.length : row.parent.children.length
          return (
            <CategoryRow
              key={row.category.id}
              row={row}
              now={now}
              actions={rowActions(row, levelSize, summary)}
              handlers={handlers}
              flash={row.category.id === flashId}
              active={row.category.id === activeId}
              onFlashEnd={onFlashEnd}
              onToggleExpanded={toggle}
            />
          )
        })}
      </TableBody>
    </Table>
  )
}
