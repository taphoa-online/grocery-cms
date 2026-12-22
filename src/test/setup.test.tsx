// Test khói: chứng minh Vitest + jsdom + Testing Library + jest-dom chạy được trong repo.
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { Button } from "@/components/ui/button"

describe("bộ test", () => {
  it("render component và tìm theo vai trò", () => {
    render(<Button>Lưu thay đổi</Button>)

    expect(
      screen.getByRole("button", { name: "Lưu thay đổi" })
    ).toBeInTheDocument()
  })

  it("mô phỏng thao tác người dùng", async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Thêm danh mục</Button>)

    await userEvent.click(screen.getByRole("button", { name: "Thêm danh mục" }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it("nút bị khoá không nhận thao tác", async () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Xoá danh mục
      </Button>
    )

    await userEvent.click(screen.getByRole("button", { name: "Xoá danh mục" }))

    expect(screen.getByRole("button", { name: "Xoá danh mục" })).toBeDisabled()
    expect(onClick).not.toHaveBeenCalled()
  })
})
