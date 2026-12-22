import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { PageHeader } from "@/components/layout/page-header"
import { t } from "@/locales"

describe("PageHeader", () => {
  it("tiêu đề là h1, có mô tả và hành động", () => {
    render(
      <PageHeader
        title="Quản lý danh mục sản phẩm"
        description="42 / 500 danh mục"
        actions={<button>Thêm danh mục</button>}
      />
    )

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Quản lý danh mục sản phẩm",
      })
    ).toBeInTheDocument()
    expect(screen.getByText("42 / 500 danh mục")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Thêm danh mục" })
    ).toBeInTheDocument()
  })

  it("đặt tiêu đề tab trình duyệt", () => {
    render(<PageHeader title="Danh mục" />)

    expect(document.title).toBe(`Danh mục · ${t.app.name}`)
  })

  it("không có mô tả và hành động thì không render khối rỗng", () => {
    const { container } = render(<PageHeader title="Danh mục" />)

    expect(container.querySelector("p")).toBeNull()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })
})
