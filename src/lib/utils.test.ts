import { describe, expect, it } from "vitest"

import { cn } from "@/lib/utils"

describe("cn", () => {
  it("giữ cả cỡ chữ token và màu chữ token", () => {
    expect(cn("text-body", "text-ink")).toBe("text-body text-ink")
    expect(cn("text-page-title", "text-ink-2")).toBe(
      "text-page-title text-ink-2"
    )
    expect(cn("text-primary-foreground", "text-body-strong")).toBe(
      "text-primary-foreground text-body-strong"
    )
  })

  it("cỡ chữ token sau thắng cỡ chữ trước", () => {
    expect(cn("text-body-strong", "text-caption")).toBe("text-caption")
    expect(cn("text-sm", "text-table-head")).toBe("text-table-head")
  })

  it("màu sau thắng màu trước", () => {
    expect(cn("bg-primary", "bg-danger-strong")).toBe("bg-danger-strong")
    expect(cn("text-ink", "text-ink-2")).toBe("text-ink-2")
  })

  it("bo góc pill và bóng token thuộc đúng nhóm", () => {
    expect(cn("rounded-pill", "rounded-md")).toBe("rounded-md")
    expect(cn("rounded-md", "rounded-pill")).toBe("rounded-pill")
    expect(cn("shadow-popover", "shadow-overlay")).toBe("shadow-overlay")
  })

  it("bỏ qua giá trị rỗng, false, null, undefined", () => {
    expect(cn("px-4", false, null, undefined, "", "py-2")).toBe("px-4 py-2")
    expect(cn()).toBe("")
  })
})
