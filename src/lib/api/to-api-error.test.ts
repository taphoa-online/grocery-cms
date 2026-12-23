import { describe, expect, it } from "vitest"

import { ApiError } from "@/lib/api/api-error"

import { toApiErrorLike } from "@/lib/api/to-api-error"

describe("toApiErrorLike", () => {
  it("ApiError giữ nguyên", () => {
    const error = new ApiError({
      status: 409,
      code: "CATEGORY_IN_USE",
      title: null,
      detail: null,
      fieldErrors: [],
      traceId: "t-1",
    })
    expect(toApiErrorLike(error)).toBe(error)
  })

  it.each([[new TypeError("x")], ["chuỗi"], [null], [undefined]])(
    "%j → UNKNOWN, không traceId",
    (input) => {
      expect(toApiErrorLike(input)).toEqual({
        status: 0,
        code: "UNKNOWN",
        fieldErrors: [],
        traceId: null,
      })
    }
  )
})
