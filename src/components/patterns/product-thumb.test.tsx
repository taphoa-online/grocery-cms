import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ProductThumb } from "@/components/patterns/product-thumb"

const image = () => document.querySelector("img")

describe("ProductThumb", () => {
  it("có ảnh: tải lười, địa chỉ theo gốc API", () => {
    render(<ProductThumb url="/api/images/a.jpg" alt="Coca" />)
    expect(screen.getByRole("img", { name: "Coca" })).toBe(image())
    expect(image()).toHaveAttribute("loading", "lazy")
    expect(image()?.getAttribute("src")).toMatch(/\/api\/images\/a\.jpg$/)
  })

  it.each([[null], [undefined], ["//evil.com/a.jpg"]])(
    "%j → ảnh thay thế, vẫn đọc được tên",
    (url) => {
      render(<ProductThumb url={url} alt="Coca" />)
      expect(image()).toBeNull()
      expect(screen.getByRole("img", { name: "Coca" })).toBeInTheDocument()
    }
  )

  it("ảnh lỗi → ảnh thay thế; đổi sang ảnh khác thì thử lại", () => {
    const { rerender } = render(<ProductThumb url="/api/images/a.jpg" />)
    fireEvent.error(image()!)
    expect(image()).toBeNull()
    rerender(<ProductThumb url="/api/images/b.jpg" />)
    expect(image()).not.toBeNull()
  })
})
