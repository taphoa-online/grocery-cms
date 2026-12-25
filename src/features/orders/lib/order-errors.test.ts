import { describe, expect, it } from "vitest"

import type { ApiErrorLike } from "@/lib/api/to-api-error"

import { mapOrderError } from "./order-errors"

const err = (
  code: string,
  extra: Partial<ApiErrorLike> = {}
): ApiErrorLike => ({
  status: 400,
  code,
  fieldErrors: [],
  traceId: "t-1",
  ...extra,
})
const fe = (field: string, reason: string, params = {}) => ({
  field,
  reason,
  message: "cau may chu",
  params,
})
const message = (messageKey: string) => ({
  kind: "message",
  messageKey,
  traceId: "t-1",
})
const reread = (why: string) => ({ kind: "reread", why, traceId: "t-1" })

describe("mapOrderError", () => {
  it.each(["load", "action"] as const)("chung cho %s", (op) => {
    expect(mapOrderError(err("SESSION_ENDED"), op)).toEqual({ kind: "none" })
    expect(mapOrderError(err("ORDER_NOT_FOUND"), op)).toEqual({
      kind: "gone",
      traceId: "t-1",
    })
    expect(mapOrderError(err("AUTH_FORBIDDEN"), op)).toEqual(
      message("forbidden")
    )
  })

  it.each(["NETWORK_ERROR", "INTERNAL_ERROR", "SOMETHING"])(
    "tải lỗi %s → loadFailed",
    (code) => {
      expect(mapOrderError(err(code), "load")).toEqual(message("loadFailed"))
    }
  )

  it.each([
    ["ORDER_VERSION_CONFLICT", 409, reread("conflict")],
    ["ORDER_INVALID_TRANSITION", 409, reread("conflict")],
    ["NETWORK_ERROR", 0, reread("uncertain")],
    ["TIMEOUT", 0, reread("uncertain")],
    ["UNKNOWN", 0, reread("uncertain")],
    ["UNEXPECTED_RESPONSE", 200, reread("uncertain")],
    ["INTERNAL_ERROR", 500, reread("uncertain")],
    ["MALFORMED_REQUEST", 400, message("actionInvalid")],
    ["VALIDATION_FAILED", 400, message("actionInvalid")],
    ["SOMETHING", 422, message("actionInvalid")],
  ])("thao tác lỗi %s (%i)", (code, status, expected) => {
    expect(mapOrderError(err(code, { status }), "action")).toEqual(expected)
  })

  it("VALIDATION_FAILED: đúng ô → lỗi ô; trường khác → câu chung", () => {
    const map = (reason: string, params = {}, field = "reason") =>
      mapOrderError(
        err("VALIDATION_FAILED", { fieldErrors: [fe(field, reason, params)] }),
        "action",
        "reason"
      )
    expect(map("REQUIRED")).toEqual({
      kind: "field",
      error: { key: "required" },
    })
    expect(map("TOO_LONG", { max: 500 })).toEqual({
      kind: "field",
      error: { key: "tooLong", max: 500 },
    })
    expect(map("INVALID_FORMAT")).toEqual({
      kind: "field",
      error: { key: "server", message: "cau may chu" },
    })
    expect(map("REQUIRED", {}, "version")).toEqual(message("actionInvalid"))
  })

  it("thiếu traceId → null", () => {
    expect(
      mapOrderError(err("TIMEOUT", { traceId: null }), "action")
    ).toMatchObject({ traceId: null })
  })
})
