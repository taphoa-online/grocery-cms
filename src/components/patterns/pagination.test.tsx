import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, useLocation } from "react-router"
import { describe, expect, it, vi } from "vitest"

import { Pagination } from "@/components/patterns/pagination"
import { t } from "@/locales"

const texts = t.common.pagination

function Where() {
  return <output>{useLocation().search}</output>
}

function setup(page: number, totalPages: number, onNavigate = vi.fn()) {
  render(
    <MemoryRouter>
      <Pagination
        page={page}
        totalPages={totalPages}
        linkTo={(p) => ({ search: `?page=${p}` })}
        onNavigate={onNavigate}
      />
      <Where />
    </MemoryRouter>
  )
  return onNavigate
}

describe("Pagination", () => {
  it("một trang → không hiện", () => {
    setup(1, 1)
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
  })

  it("trang hiện tại có aria-current; đầu và cuối khoá Trước / Sau", () => {
    setup(1, 3)
    expect(screen.getByRole("link", { name: texts.page(1) })).toHaveAttribute(
      "aria-current",
      "page"
    )
    expect(
      screen.queryByRole("link", { name: texts.previous })
    ).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: texts.next })).toHaveAttribute(
      "href",
      "/?page=2"
    )
  })

  it("bàn phím: Tab tới một trang rồi Enter", async () => {
    const onNavigate = setup(2, 3)
    await userEvent.tab() // Trước
    await userEvent.tab() // 1
    await userEvent.tab() // 2
    await userEvent.tab() // 3
    expect(screen.getByRole("link", { name: texts.page(3) })).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    expect(screen.getByRole("status")).toHaveTextContent("?page=3")
    expect(onNavigate).toHaveBeenCalledTimes(1)
  })
})
