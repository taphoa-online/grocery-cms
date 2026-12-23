import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import { mapLoginError, type AuthErrorLike } from "./auth-errors"

const err = (overrides: Partial<AuthErrorLike>): AuthErrorLike => ({
  status: 400,
  code: "VALIDATION_FAILED",
  fieldErrors: [],
  traceId: "trace-1",
  retryAfterSeconds: null,
  ...overrides,
})

const fieldError = (field: string, message: string | null = null) => ({
  field,
  reason: "NOT_BLANK",
  message,
  params: {},
})

describe("mapLoginError", () => {
  it("VALIDATION_FAILED có lỗi ô → lỗi dưới ô, focus ô đầu theo thứ tự form", () => {
    expect(
      mapLoginError(
        err({
          fieldErrors: [
            fieldError("password", "Bắt buộc"),
            fieldError("email", "Sai định dạng"),
          ],
        }),
        0
      )
    ).toEqual({
      kind: "fields",
      fields: { email: "Sai định dạng", password: "Bắt buộc" },
      focus: "email",
      clear: [],
    })
  })

  it("lỗi ô không có message → câu chung của ô", () => {
    expect(
      mapLoginError(err({ fieldErrors: [fieldError("password")] }), 0)
    ).toMatchObject({
      kind: "fields",
      fields: { password: t.auth.fieldErrors.server },
      focus: "password",
    })
  })

  it.each([
    ["không có fieldErrors", []],
    ["field lạ", [fieldError("username", "x")]],
  ])("VALIDATION_FAILED %s → banner danger", (_name, fieldErrors) => {
    expect(mapLoginError(err({ fieldErrors }), 0)).toEqual({
      kind: "banner",
      tone: "danger",
      message: t.auth.errors.validationFailed,
      traceId: "trace-1",
      clear: [],
      focus: null,
    })
  })

  it("AUTH_INVALID_CREDENTIALS → banner, xoá và focus ô mật khẩu", () => {
    expect(
      mapLoginError(
        err({ status: 401, code: "AUTH_INVALID_CREDENTIALS", traceId: null }),
        0
      )
    ).toEqual({
      kind: "banner",
      tone: "danger",
      message: t.auth.errors.invalidCredentials,
      traceId: null,
      clear: ["password"],
      focus: "password",
    })
  })

  it("SESSION_ENDED → không hiện gì", () => {
    expect(
      mapLoginError(err({ status: 401, code: "SESSION_ENDED" }), 0)
    ).toEqual({ kind: "none" })
  })

  it.each([
    ["NETWORK_ERROR", 0, t.errors.byCode.NETWORK_ERROR],
    ["TIMEOUT", 0, t.errors.byCode.TIMEOUT],
    ["INTERNAL_ERROR", 500, t.errors.byCode.INTERNAL_ERROR],
    ["UNEXPECTED_RESPONSE", 502, t.errors.byCode.UNEXPECTED_RESPONSE],
    ["AUTH_CSRF_INVALID", 403, t.errors.fallback],
    ["MA_LA", 418, t.errors.fallback],
  ])(
    "%s → banner danger câu theo code + mã tra cứu",
    (code, status, message) => {
      expect(mapLoginError(err({ code, status }), 0)).toEqual({
        kind: "banner",
        tone: "danger",
        message,
        traceId: "trace-1",
        clear: [],
        focus: null,
      })
    }
  )

  it("AUTH_LOGIN_LOCKED có Retry-After → locked kèm giờ mở, xoá mật khẩu", () => {
    expect(
      mapLoginError(
        err({ status: 429, code: "AUTH_LOGIN_LOCKED", retryAfterSeconds: 900 }),
        1_000
      )
    ).toEqual({
      kind: "locked",
      until: 901_000,
      traceId: "trace-1",
      clear: ["password"],
    })
  })

  it.each([null, undefined])(
    "AUTH_LOGIN_LOCKED thiếu Retry-After (%s) → locked không giờ",
    (retryAfterSeconds) => {
      expect(
        mapLoginError(
          err({ status: 429, code: "AUTH_LOGIN_LOCKED", retryAfterSeconds }),
          1_000
        )
      ).toMatchObject({ kind: "locked", until: null })
    }
  )
})
