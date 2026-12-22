import { describe, expect, it } from "vitest"

import { ApiError } from "@/lib/api/api-error"
import { MAX_QUERY_RETRIES, shouldRetry } from "@/lib/api/retry"

const apiError = (status: number, code = "X") =>
  new ApiError({
    status,
    code,
    title: null,
    detail: null,
    fieldErrors: [],
    traceId: null,
  })

describe("shouldRetry", () => {
  it.each([
    ["mất mạng", apiError(0, "NETWORK_ERROR")],
    ["quá thời gian chờ", apiError(0, "TIMEOUT")],
    ["500", apiError(500, "INTERNAL_ERROR")],
    ["503", apiError(503, "UNEXPECTED_RESPONSE")],
  ])("thử lại lỗi tạm thời: %s", (_, error) => {
    expect(shouldRetry(0, error)).toBe(true)
    expect(shouldRetry(1, error)).toBe(true)
  })

  it.each([400, 404, 409, 422, 499])("không thử lại %i", (status) => {
    expect(shouldRetry(0, apiError(status))).toBe(false)
  })

  it("dừng sau MAX_QUERY_RETRIES lần", () => {
    expect(MAX_QUERY_RETRIES).toBe(2)
    expect(shouldRetry(2, apiError(503))).toBe(false)
    expect(shouldRetry(5, apiError(0, "NETWORK_ERROR"))).toBe(false)
  })

  it("status 0 nhưng code khác (UNKNOWN) → không thử lại", () => {
    expect(shouldRetry(0, apiError(0, "UNKNOWN"))).toBe(false)
  })

  it.each([
    ["Error thường (lỗi lập trình)", new TypeError("x is undefined")],
    ["chuỗi", "boom"],
    ["null", null],
    ["undefined", undefined],
  ])("không phải ApiError → không thử lại: %s", (_, error) => {
    expect(shouldRetry(0, error)).toBe(false)
  })
})
