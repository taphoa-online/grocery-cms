import { describe, expect, it } from "vitest"

import { ApiError } from "@/lib/api/api-error"
import { t } from "@/locales"

import {
  mapLoginError,
  mapPasswordError,
  toAuthErrorLike,
  type AuthErrorLike,
} from "./auth-errors"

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

describe("mapPasswordError", () => {
  it("VALIDATION_FAILED có lỗi ô → lỗi dưới ô, focus theo thứ tự form", () => {
    expect(
      mapPasswordError(
        err({
          fieldErrors: [
            fieldError("newPassword", "Qua ngan"),
            fieldError("currentPassword", null),
          ],
        }),
        0
      )
    ).toEqual({
      kind: "fields",
      fields: {
        currentPassword: t.auth.fieldErrors.server,
        newPassword: "Qua ngan",
      },
      focus: "currentPassword",
      clear: [],
    })
  })

  it("VALIDATION_FAILED chỉ có ô lạ (vd. email) → banner chung", () => {
    expect(
      mapPasswordError(err({ fieldErrors: [fieldError("email")] }), 0)
    ).toEqual({
      kind: "banner",
      tone: "danger",
      message: t.auth.errors.validationFailed,
      traceId: "trace-1",
      clear: [],
      focus: null,
    })
  })

  it("AUTH_CURRENT_PASSWORD_INCORRECT → lỗi ô hiện tại, xoá + focus ô đó", () => {
    expect(
      mapPasswordError(
        err({ status: 422, code: "AUTH_CURRENT_PASSWORD_INCORRECT" }),
        0
      )
    ).toEqual({
      kind: "fields",
      fields: {
        currentPassword: t.auth.fieldErrors.currentPasswordIncorrect,
      },
      focus: "currentPassword",
      clear: ["currentPassword"],
    })
  })

  it("AUTH_PASSWORD_UNCHANGED → lỗi ô mật khẩu mới, không xoá", () => {
    expect(
      mapPasswordError(err({ status: 422, code: "AUTH_PASSWORD_UNCHANGED" }), 0)
    ).toEqual({
      kind: "fields",
      fields: { newPassword: t.auth.fieldErrors.passwordUnchanged },
      focus: "newPassword",
      clear: [],
    })
  })

  it("AUTH_LOGIN_LOCKED có Retry-After → locked, xoá mật khẩu hiện tại", () => {
    expect(
      mapPasswordError(
        err({ status: 429, code: "AUTH_LOGIN_LOCKED", retryAfterSeconds: 900 }),
        1_000
      )
    ).toEqual({
      kind: "locked",
      until: 901_000,
      traceId: "trace-1",
      clear: ["currentPassword"],
    })
  })

  it("AUTH_LOGIN_LOCKED thiếu Retry-After → locked không giờ mở", () => {
    expect(
      mapPasswordError(err({ status: 429, code: "AUTH_LOGIN_LOCKED" }), 1_000)
    ).toMatchObject({ kind: "locked", until: null })
  })

  it("SESSION_ENDED → không hiện gì", () => {
    expect(
      mapPasswordError(err({ status: 401, code: "SESSION_ENDED" }), 0)
    ).toEqual({ kind: "none" })
  })

  it("AUTH_FORBIDDEN → banner câu không có quyền", () => {
    expect(
      mapPasswordError(err({ status: 403, code: "AUTH_FORBIDDEN" }), 0)
    ).toMatchObject({
      kind: "banner",
      tone: "danger",
      message: t.errors.byCode.AUTH_FORBIDDEN,
    })
  })

  it.each(["NETWORK_ERROR", "INTERNAL_ERROR", "MA_LA"])(
    "%s → banner câu có sẵn theo code, kèm mã tra cứu",
    (code) => {
      expect(mapPasswordError(err({ status: 500, code }), 0)).toMatchObject({
        kind: "banner",
        traceId: "trace-1",
        clear: [],
      })
    }
  )
})

describe("toAuthErrorLike", () => {
  it("ApiError → giữ nguyên, kể cả retryAfterSeconds", () => {
    const error = new ApiError({
      status: 429,
      code: "AUTH_LOGIN_LOCKED",
      title: null,
      detail: null,
      fieldErrors: [],
      traceId: "trace-1",
      retryAfterSeconds: 900,
    })
    expect(toAuthErrorLike(error)).toBe(error)
  })

  it.each([new TypeError("bug"), "chuoi", null, undefined])(
    "không phải ApiError (%s) → UNKNOWN",
    (error) => {
      expect(toAuthErrorLike(error)).toMatchObject({
        code: "UNKNOWN",
        traceId: null,
        fieldErrors: [],
      })
    }
  )
})
