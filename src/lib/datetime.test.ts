import { describe, expect, it } from "vitest"

import { formatTimeOfDay, formatUpdatedAt } from "@/lib/datetime"

// 2026-12-22 10:00 giờ VN
const now = new Date("2026-12-22T03:00:00Z")

describe("formatUpdatedAt", () => {
  it("cùng ngày VN → giờ:phút", () => {
    expect(formatUpdatedAt("2026-12-22T02:30:00Z", now)).toEqual({
      short: "09:30",
      full: "09:30 22/12/2026",
    })
  })

  it("khác ngày, cùng năm → ngày/tháng", () => {
    expect(formatUpdatedAt("2026-12-21T02:30:00Z", now)?.short).toBe("21/12")
  })

  it("23:30 UTC là sáng hôm sau ở VN", () => {
    // 21/12 23:30 UTC = 22/12 06:30 giờ VN → cùng ngày với now
    expect(formatUpdatedAt("2026-12-21T23:30:00Z", now)).toEqual({
      short: "06:30",
      full: "06:30 22/12/2026",
    })
  })

  it("nửa đêm VN: 16:59 UTC vẫn là hôm trước", () => {
    expect(formatUpdatedAt("2026-12-21T16:59:00Z", now)?.short).toBe("21/12")
    expect(formatUpdatedAt("2026-12-21T17:00:00Z", now)?.short).toBe("00:00")
  })

  it("khác năm → ngày/tháng/năm", () => {
    expect(formatUpdatedAt("2025-12-21T02:30:00Z", now)?.short).toBe(
      "21/12/2025"
    )
  })

  it("giao thừa: 31/12 17:00 UTC đã là năm mới ở VN", () => {
    const newYear = new Date("2027-01-01T03:00:00Z")
    expect(formatUpdatedAt("2026-12-31T17:00:00Z", newYear)?.short).toBe(
      "00:00"
    )
  })

  it("truyền múi giờ khác", () => {
    expect(formatUpdatedAt("2026-12-22T02:30:00Z", now, "UTC")?.short).toBe(
      "02:30"
    )
  })

  it.each([["không phải ngày"], [""], [null], [undefined]])(
    "%j → null",
    (input) => {
      expect(formatUpdatedAt(input, now)).toBeNull()
    }
  )

  it("now không hợp lệ → null", () => {
    expect(
      formatUpdatedAt("2026-12-22T02:30:00Z", new Date(Number.NaN))
    ).toBeNull()
  })
})

describe("formatTimeOfDay", () => {
  it("giờ Việt Nam HH:mm", () => {
    expect(formatTimeOfDay(Date.parse("2026-12-23T08:15:00Z"))).toBe("15:15")
  })

  it("qua nửa đêm theo giờ Việt Nam", () => {
    expect(formatTimeOfDay(new Date("2026-12-23T23:30:00Z"))).toBe("06:30")
  })

  it("múi giờ tuỳ chọn", () => {
    expect(formatTimeOfDay(Date.parse("2026-12-23T08:15:00Z"), "UTC")).toBe(
      "08:15"
    )
  })

  it.each([Number.NaN, new Date("x")])("%s → null", (at) => {
    expect(formatTimeOfDay(at)).toBeNull()
  })
})
