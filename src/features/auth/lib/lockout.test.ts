import { describe, expect, it } from "vitest"

import { computeLockUntil, isLocked } from "./lockout"

describe("computeLockUntil", () => {
  it("900 giây → receivedAt + 900000", () => {
    expect(computeLockUntil(900, 1_000)).toBe(901_000)
  })

  it("0 giây → receivedAt", () => {
    expect(computeLockUntil(0, 1_000)).toBe(1_000)
  })

  it.each([null, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "%s → null",
    (seconds) => {
      expect(computeLockUntil(seconds, 1_000)).toBeNull()
    }
  )
})

describe("isLocked", () => {
  const lock = { email: "an@taphoa.vn", until: 10_000 }

  it("cùng email, trước giờ mở → true", () => {
    expect(isLocked(lock, "an@taphoa.vn", 9_999)).toBe(true)
  })

  it("đúng giờ mở → false", () => {
    expect(isLocked(lock, "an@taphoa.vn", 10_000)).toBe(false)
  })

  it("email khác → false", () => {
    expect(isLocked(lock, "binh@taphoa.vn", 0)).toBe(false)
  })

  it("so email sau khi cắt khoảng trắng, không phân biệt hoa thường", () => {
    expect(isLocked(lock, "  AN@TapHoa.vn ", 0)).toBe(true)
  })

  it("không có khoá → false", () => {
    expect(isLocked(null, "an@taphoa.vn", 0)).toBe(false)
  })
})
