import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Button } from "@/components/ui/button"

const classOf = (name: string) =>
  screen.getByRole("button", { name }).className.split(" ")

describe("Button", () => {
  it("mặc định là nút primary pill cao 36px", () => {
    render(<Button>Lưu</Button>)

    expect(classOf("Lưu")).toEqual(
      expect.arrayContaining([
        "bg-primary",
        "rounded-pill",
        "h-9",
        "px-4",
        "text-body-strong",
      ])
    )
  })

  it.each([
    ["secondary", ["border-border-input", "bg-canvas", "text-ink"]],
    ["ghost", ["text-ink-2"]],
    ["destructive", ["bg-danger-strong", "text-primary-foreground"]],
  ] as const)("biến thể %s dùng đúng token", (variant, expected) => {
    render(<Button variant={variant}>Nút</Button>)

    expect(classOf("Nút")).toEqual(expect.arrayContaining([...expected]))
    expect(classOf("Nút")).not.toContain("bg-primary")
  })

  it("nút icon bo 8px thay vì pill", () => {
    render(<Button size="icon" aria-label="Mở menu" />)

    expect(classOf("Mở menu")).toContain("rounded-md")
    expect(classOf("Mở menu")).not.toContain("rounded-pill")
  })

  it("className truyền thêm thắng class mặc định cùng nhóm", () => {
    render(<Button className="px-6">Lưu</Button>)

    expect(classOf("Lưu")).toContain("px-6")
    expect(classOf("Lưu")).not.toContain("px-4")
  })

  it("mặc định type=button, giữ type=submit khi ghi rõ", () => {
    render(
      <>
        <Button>Huỷ</Button>
        <Button type="submit">Lưu</Button>
      </>
    )

    expect(screen.getByRole("button", { name: "Huỷ" })).toHaveAttribute(
      "type",
      "button"
    )
    expect(screen.getByRole("button", { name: "Lưu" })).toHaveAttribute(
      "type",
      "submit"
    )
  })

  it("asChild render phần tử con, không ép type", () => {
    render(
      <Button asChild>
        <a href="/categories">Danh mục</a>
      </Button>
    )

    const link = screen.getByRole("link", { name: "Danh mục" })
    expect(link).not.toHaveAttribute("type")
    expect(link.className).toContain("rounded-pill")
  })
})
