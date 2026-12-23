import { describe, expect, it } from "vitest"

import {
  parseProblem,
  parseRetryAfter,
  toApiErrorInfo,
} from "@/lib/api/problem"

const conflict = {
  type: "about:blank",
  title: "Conflict",
  status: 409,
  detail: "Dữ liệu đã bị người khác thay đổi, vui lòng tải lại",
  instance: "/api/admin/categories/5",
  code: "CATEGORY_VERSION_CONFLICT",
  traceId: "4f1c-trace",
  timestamp: "2026-12-22T09:30:00Z",
  errors: [],
}

describe("parseProblem", () => {
  it("đọc đủ trường của problem+json", () => {
    expect(parseProblem(409, conflict)).toEqual({
      status: 409,
      code: "CATEGORY_VERSION_CONFLICT",
      title: "Conflict",
      detail: "Dữ liệu đã bị người khác thay đổi, vui lòng tải lại",
      fieldErrors: [],
      traceId: "4f1c-trace",
    })
  })

  it("đọc lỗi theo trường của 400 VALIDATION_FAILED", () => {
    const info = parseProblem(400, {
      code: "VALIDATION_FAILED",
      errors: [
        {
          field: "name",
          reason: "SIZE",
          params: { max: 100 },
          message: "Tối đa 100 ký tự",
        },
        { field: "id", reason: "INVALID_TYPE" },
      ],
    })

    expect(info.fieldErrors).toEqual([
      {
        field: "name",
        reason: "SIZE",
        params: { max: 100 },
        message: "Tối đa 100 ký tự",
      },
      { field: "id", reason: "INVALID_TYPE", params: {}, message: null },
    ])
  })

  it("lọc phần tử errors hỏng: không phải object, thiếu hoặc rỗng field", () => {
    const info = parseProblem(400, {
      code: "VALIDATION_FAILED",
      errors: [
        null,
        "x",
        1,
        [],
        { reason: "X" },
        { field: "" },
        { field: "ok" },
      ],
    })

    expect(info.fieldErrors.map((e) => e.field)).toEqual(["ok"])
  })

  it.each([
    ["chuỗi", "x"],
    ["object", { a: 1 }],
    ["null", null],
  ])("errors là %s → mảng rỗng", (_, errors) => {
    expect(
      parseProblem(400, { code: "VALIDATION_FAILED", errors }).fieldErrors
    ).toEqual([])
  })

  it.each([
    ["trang HTML 502 của proxy", 502, "<html><body>Bad Gateway</body></html>"],
    ["body rỗng", 500, ""],
    ["không có body", 404, undefined],
    ["null", 500, null],
    ["mảng", 400, [1, 2]],
    ["số", 500, 42],
    ["JSON không có code", 500, { error: "Internal Server Error" }],
    ["code rỗng", 400, { code: "" }],
    ["code không phải chuỗi", 400, { code: 123 }],
  ])("%s → UNEXPECTED_RESPONSE, giữ status", (_, status, data) => {
    const info = parseProblem(status, data)
    expect(info.code).toBe("UNEXPECTED_RESPONSE")
    expect(info.status).toBe(status)
    expect(info.title).toBeNull()
    expect(info.detail).toBeNull()
    expect(info.fieldErrors).toEqual([])
  })

  it("thiếu traceId trong body → dùng mã client đã gửi", () => {
    expect(parseProblem(502, "<html/>", "req-1").traceId).toBe("req-1")
    expect(parseProblem(409, { code: "X" }, "req-1").traceId).toBe("req-1")
  })

  it("traceId trong body thắng mã client", () => {
    expect(parseProblem(409, conflict, "req-1").traceId).toBe("4f1c-trace")
  })

  it("không có traceId nào → null", () => {
    expect(parseProblem(409, { code: "X" }).traceId).toBeNull()
  })
})

describe("toApiErrorInfo", () => {
  it("có status → đọc body", () => {
    expect(toApiErrorInfo({ status: 409, data: conflict }).code).toBe(
      "CATEGORY_VERSION_CONFLICT"
    )
  })

  it("mất mạng → NETWORK_ERROR, status 0, giữ mã request", () => {
    expect(
      toApiErrorInfo({ transportCode: "ERR_NETWORK", requestId: "req-1" })
    ).toEqual({
      status: 0,
      code: "NETWORK_ERROR",
      title: null,
      detail: null,
      fieldErrors: [],
      traceId: "req-1",
      retryAfterSeconds: null,
    })
  })

  it("429 có Retry-After → retryAfterSeconds", () => {
    expect(
      toApiErrorInfo({
        status: 429,
        data: { code: "AUTH_LOGIN_LOCKED" },
        retryAfter: "900",
      }).retryAfterSeconds
    ).toBe(900)
  })

  it("429 không có Retry-After → null", () => {
    expect(
      toApiErrorInfo({ status: 429, data: { code: "AUTH_LOGIN_LOCKED" } })
        .retryAfterSeconds
    ).toBeNull()
  })

  it("lỗi mạng bỏ qua Retry-After → null", () => {
    expect(
      toApiErrorInfo({ transportCode: "ERR_NETWORK", retryAfter: "60" })
        .retryAfterSeconds
    ).toBeNull()
  })

  it.each(["ECONNABORTED", "ETIMEDOUT"])("%s → TIMEOUT", (transportCode) => {
    expect(toApiErrorInfo({ transportCode }).code).toBe("TIMEOUT")
  })

  it.each([
    ["object rỗng", {}],
    ["status 0", { status: 0 }],
    ["mã đường truyền lạ", { transportCode: "ERR_BAD_OPTION" }],
  ])("%s → UNKNOWN", (_, failure) => {
    const info = toApiErrorInfo(failure)
    expect(info.code).toBe("UNKNOWN")
    expect(info.status).toBe(0)
    expect(info.traceId).toBeNull()
  })

  it("có status nhưng không có body → UNEXPECTED_RESPONSE", () => {
    expect(toApiErrorInfo({ status: 503 }).code).toBe("UNEXPECTED_RESPONSE")
  })
})

describe("parseRetryAfter", () => {
  it.each([
    ["900", 900],
    ["0", 0],
    [" 60 ", 60],
    [900, 900],
    [0, 0],
  ])("%j → %i giây", (value, expected) => {
    expect(parseRetryAfter(value)).toBe(expected)
  })

  it.each([
    "-1",
    "1.5",
    "abc",
    "Wed, 21 Oct 2026 07:28:00 GMT",
    "",
    "  ",
    null,
    undefined,
    -1,
    1.5,
    Number.NaN,
    ["900"],
    {},
  ])("%j → null", (value) => {
    expect(parseRetryAfter(value)).toBeNull()
  })
})
