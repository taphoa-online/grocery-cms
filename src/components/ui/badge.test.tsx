import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

describe("Badge", () => {
  it("mặc định tone neutral", () => {
    render(<Badge>Đang ẩn</Badge>)

    expect(screen.getByText("Đang ẩn").className).toContain("bg-neutral-bg")
  })

  it.each([
    ["success", "bg-success-bg", "text-success-fg"],
    ["warning", "bg-warning-bg", "text-warning-fg"],
    ["danger", "bg-danger-bg", "text-danger-fg"],
    ["info", "bg-info-bg", "text-info-fg"],
  ] as const)("tone %s dùng cặp nền/chữ trạng thái", (tone, bg, fg) => {
    render(<Badge tone={tone}>Nhãn</Badge>)

    const badge = screen.getByText("Nhãn")
    expect(badge.className).toContain(bg)
    expect(badge.className).toContain(fg)
    expect(badge).toHaveAttribute("data-tone", tone)
  })
})

describe("Input", () => {
  it("gắn với nhãn và báo lỗi qua aria-invalid", () => {
    render(
      <>
        <Label htmlFor="name">Tên</Label>
        <Input id="name" aria-invalid />
      </>
    )

    const input = screen.getByRole("textbox", { name: "Tên" })
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(input.className).toContain("aria-invalid:border-danger-strong")
    expect(input.className).toContain("border-border-input")
  })
})
