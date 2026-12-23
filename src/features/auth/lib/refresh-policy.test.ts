import { describe, expect, it } from "vitest"

import { ApiError } from "@/lib/api/api-error"

import { classifyRefreshFailure, refreshRetryDecision } from "./refresh-policy"

const apiError = (status: number, code: string) =>
  new ApiError({
    status,
    code,
    title: null,
    detail: null,
    fieldErrors: [],
    traceId: null,
  })

describe("classifyRefreshFailure", () => {
  it.each([
    [409, "AUTH_REFRESH_RETRY", "retry"],
    [401, "AUTH_SESSION_EXPIRED", "expired"],
    [401, "AUTH_REQUIRED", "no-session"],
    [401, "MA_LA", "no-session"],
    [403, "AUTH_CSRF_INVALID", "transient"],
    [0, "NETWORK_ERROR", "transient"],
    [0, "TIMEOUT", "transient"],
    [500, "INTERNAL_ERROR", "transient"],
    [502, "UNEXPECTED_RESPONSE", "transient"],
    [409, "CATEGORY_VERSION_CONFLICT", "transient"],
  ])("%i %s → %s", (status, code, expected) => {
    expect(classifyRefreshFailure(apiError(status, code))).toBe(expected)
  })

  it.each([new Error("boom"), null, undefined, { status: 401 }])(
    "không phải ApiError (%j) → transient",
    (error) => {
      expect(classifyRefreshFailure(error)).toBe("transient")
    }
  )
})

describe("refreshRetryDecision", () => {
  it("lần 0 và 1 → thử lại sau 300 ms", () => {
    expect(refreshRetryDecision(0)).toEqual({ retry: true, delayMs: 300 })
    expect(refreshRetryDecision(1)).toEqual({ retry: true, delayMs: 300 })
  })

  it("đã thử lại 2 lần → thôi", () => {
    expect(refreshRetryDecision(2)).toEqual({ retry: false })
  })

  it("max = 0 → không thử lại", () => {
    expect(refreshRetryDecision(0, 0)).toEqual({ retry: false })
  })

  it("số âm coi như 0", () => {
    expect(refreshRetryDecision(-3)).toEqual({ retry: true, delayMs: 300 })
  })
})
