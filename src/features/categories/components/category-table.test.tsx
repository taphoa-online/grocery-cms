import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { TooltipProvider } from "@/components/ui/tooltip"
import { t } from "@/locales"

import { summarizeTree } from "../lib/category-tree"
import { MAX_CHILDREN, MAX_TOTAL } from "../lib/limits"
import { makeRoot } from "../test/category-fixtures"
import { CategoryTable } from "./category-table"

/** Cây đúng mức tối đa: 10 gốc × (1 + 49 con) = 500 danh mục, mỗi gốc gần đủ 50 con. */
function fullTree() {
  return Array.from({ length: 10 }, (_, r) =>
    makeRoot(
      { id: (r + 1) * 1000, name: `Root ${r + 1}` },
      Array.from({ length: MAX_CHILDREN - 1 }, (_, c) => ({
        id: (r + 1) * 1000 + c + 1,
        name: `Child ${r + 1}.${c + 1}`,
      }))
    )
  )
}

function renderTable(tree = fullTree()) {
  render(
    <TooltipProvider>
      <CategoryTable
        tree={tree}
        summary={summarizeTree(tree)}
        handlers={{
          onEdit: vi.fn(),
          onAddChild: vi.fn(),
          onToggleVisibility: vi.fn(),
          onMove: vi.fn(),
          onRemove: vi.fn(),
        }}
        flashId={null}
        activeId={null}
        onFlashEnd={vi.fn()}
        onReorder={vi.fn()}
      />
    </TooltipProvider>
  )
  return screen.getByRole("table", { name: t.categories.tableLabel })
}

const bodyRows = (table: HTMLElement) =>
  within(table).getAllByRole("row").slice(1)

describe("CategoryTable — 500 danh mục (SC-002)", () => {
  // jsdom dựng 500 dòng kéo được mất vài giây; số đo hiệu năng thật lấy trên trình duyệt (T062).
  it(
    "dựng đủ 500 dòng; thu rồi mở lại một gốc không lỗi",
    { timeout: 20_000 },
    async () => {
      const user = userEvent.setup()
      const tree = fullTree()
      expect(summarizeTree(tree).total).toBe(MAX_TOTAL)
      const table = renderTable(tree)

      expect(bodyRows(table)).toHaveLength(MAX_TOTAL)

      const toggle = within(table).getByRole("button", {
        name: t.categories.toggleChildren("Root 3"),
      })
      await user.click(toggle)
      expect(toggle).toHaveAttribute("aria-expanded", "false")
      expect(bodyRows(table)).toHaveLength(MAX_TOTAL - (MAX_CHILDREN - 1))
      expect(within(table).queryByText("Child 3.1")).not.toBeInTheDocument()

      await user.click(toggle)
      expect(toggle).toHaveAttribute("aria-expanded", "true")
      expect(bodyRows(table)).toHaveLength(MAX_TOTAL)
    }
  )
})
