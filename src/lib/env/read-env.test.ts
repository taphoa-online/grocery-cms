import { describe, expect, it } from "vitest"

import { EnvError, readEnv } from "@/lib/env/read-env"
import { t } from "@/locales"

const read = (raw: Record<string, unknown> | null | undefined) =>
  readEnv(raw, t.env)

describe("readEnv", () => {
  it.each([
    ["/api", "/api"],
    ["https://api.taphoa.vn", "https://api.taphoa.vn"],
    ["http://localhost:8080/api", "http://localhost:8080/api"],
  ])("nhận %s", (value, expected) => {
    expect(read({ VITE_API_BASE_URL: value })).toEqual({ apiBaseUrl: expected })
  })

  it("bỏ dấu / cuối và khoảng trắng hai đầu", () => {
    expect(read({ VITE_API_BASE_URL: " /api/ " })).toEqual({
      apiBaseUrl: "/api",
    })
    expect(read({ VITE_API_BASE_URL: "https://x.vn//" })).toEqual({
      apiBaseUrl: "https://x.vn",
    })
  })

  it("chỉ có / thì giữ /", () => {
    expect(read({ VITE_API_BASE_URL: "/" })).toEqual({ apiBaseUrl: "/" })
  })

  it.each([
    ["thiếu biến", {}],
    ["chuỗi rỗng", { VITE_API_BASE_URL: "" }],
    ["chỉ khoảng trắng", { VITE_API_BASE_URL: "   " }],
    ["không phải chuỗi", { VITE_API_BASE_URL: 123 }],
    ["object null", null],
    ["object undefined", undefined],
  ])("%s → báo thiếu, nêu tên biến", (_, raw) => {
    expect(() => read(raw)).toThrowError(t.env.missing("VITE_API_BASE_URL"))
  })

  it.each([
    ["không có / đầu", "api"],
    ["giao thức lạ", "ftp://x.vn"],
    ["javascript:", "javascript:alert(1)"],
    ["// (URL không giao thức)", "//evil.com/api"],
  ])("%s → báo sai định dạng", (_, value) => {
    expect(() => read({ VITE_API_BASE_URL: value })).toThrowError(
      t.env.invalid("VITE_API_BASE_URL")
    )
  })

  it("lỗi là EnvError mang tên biến", () => {
    try {
      read({})
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(EnvError)
      expect((error as EnvError).variable).toBe("VITE_API_BASE_URL")
    }
  })
})
