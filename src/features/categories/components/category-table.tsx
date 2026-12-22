import { useMemo, useState } from "react"

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { t } from "@/locales"

import { flattenCategoryTree } from "../lib/category-tree"
import type { CategoryTree } from "../lib/types"
import { CategoryRow } from "./category-row"

/**
 * Bảng cây danh mục. Trạng thái thu gọn chỉ giữ trong phiên xem (mặc định mở hết, không lưu — spec Q6).
 */
export function CategoryTable({ tree }: { tree: CategoryTree }) {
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
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <CategoryRow
            key={row.category.id}
            row={row}
            now={now}
            onToggleExpanded={toggle}
          />
        ))}
      </TableBody>
    </Table>
  )
}
