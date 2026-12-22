import { describe, expect, it } from "vitest"

import { getErrorMessage, type ErrorMessages } from "@/lib/error-message"
import { t } from "@/locales"

const errors: ErrorMessages = {
  fallback: "mặc định",
  byCode: { NETWORK_ERROR: "mất mạng", TIMEOUT: "quá lâu" },
}

describe("getErrorMessage", () => {
  it("trả câu theo code đã biết", () => {
    expect(getErrorMessage("NETWORK_ERROR", errors)).toBe("mất mạng")
    expect(getErrorMessage("TIMEOUT", errors)).toBe("quá lâu")
  })

  it("code lạ → câu mặc định", () => {
    expect(getErrorMessage("SOMETHING_NEW", errors)).toBe("mặc định")
  })

  it.each([undefined, null, ""])("code %s → câu mặc định", (code) => {
    expect(getErrorMessage(code, errors)).toBe("mặc định")
  })

  it("không nhầm thuộc tính có sẵn của object là code", () => {
    expect(getErrorMessage("toString", errors)).toBe("mặc định")
    expect(getErrorMessage("__proto__", errors)).toBe("mặc định")
  })

  it("phân biệt hoa thường như backend", () => {
    expect(getErrorMessage("network_error", errors)).toBe("mặc định")
  })

  it("bộ chữ thật có câu cho các mã lỗi hệ thống của backend", () => {
    for (const code of [
      "VALIDATION_FAILED",
      "MALFORMED_REQUEST",
      "NOT_FOUND",
      "METHOD_NOT_ALLOWED",
      "UNSUPPORTED_MEDIA_TYPE",
      "INTERNAL_ERROR",
      "NETWORK_ERROR",
      "TIMEOUT",
      "UNEXPECTED_RESPONSE",
    ]) {
      expect(getErrorMessage(code, t.errors)).not.toBe(t.errors.fallback)
    }
  })
})
