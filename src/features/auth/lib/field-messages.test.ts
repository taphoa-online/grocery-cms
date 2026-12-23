import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import {
  fieldErrorTexts,
  lockMessage,
  loginFieldErrorText,
  passwordFieldErrorText,
} from "./field-messages"

const f = t.auth.fieldErrors
const e = t.auth.errors

describe("loginFieldErrorText", () => {
  it.each([
    ["email", "required", f.emailRequired],
    ["email", "tooLong", f.emailTooLong],
    ["email", "invalidEmail", f.emailInvalid],
    ["password", "required", f.passwordRequired],
    ["password", "tooLong", f.passwordTooLong],
  ] as const)("%s %s → câu đúng", (field, error, text) => {
    expect(loginFieldErrorText(field, error)).toBe(text)
  })
})

describe("passwordFieldErrorText", () => {
  it.each([
    ["currentPassword", "required", f.currentPasswordRequired],
    ["newPassword", "required", f.newPasswordRequired],
    ["confirmPassword", "required", f.confirmPasswordRequired],
    ["newPassword", "tooShort", f.newPasswordTooShort],
    ["currentPassword", "tooLong", f.passwordTooLong],
    ["newPassword", "tooLong", f.passwordTooLong],
    ["confirmPassword", "mismatch", f.mismatch],
  ] as const)("%s %s → câu đúng", (field, error, text) => {
    expect(passwordFieldErrorText(field, error)).toBe(text)
  })
})

describe("fieldErrorTexts", () => {
  it("đổi từng lỗi thành câu, bỏ ô undefined", () => {
    expect(
      fieldErrorTexts(
        { email: "required", password: undefined },
        loginFieldErrorText
      )
    ).toEqual({ email: f.emailRequired })
  })

  it("không có lỗi → bảng rỗng", () => {
    expect(fieldErrorTexts({}, loginFieldErrorText)).toEqual({})
  })
})

describe("lockMessage", () => {
  // 2026-12-23T08:30:00Z = 15:30 giờ Việt Nam.
  const until = Date.UTC(2026, 11, 23, 8, 30)

  it("đăng nhập có giờ → 'Thử lại lúc 15:30' theo giờ Việt Nam", () => {
    expect(lockMessage("login", until)).toBe(e.loginLockedUntil("15:30"))
  })

  it("đổi mật khẩu có giờ → câu của đổi mật khẩu", () => {
    expect(lockMessage("password", until)).toBe(e.passwordLockedUntil("15:30"))
  })

  it("theo múi giờ truyền vào", () => {
    expect(lockMessage("login", until, "UTC")).toBe(e.loginLockedUntil("08:30"))
  })

  it("không có giờ → 'Thử lại sau ít phút'", () => {
    expect(lockMessage("login", null)).toBe(e.loginLocked)
    expect(lockMessage("password", null)).toBe(e.passwordLocked)
  })

  it("giờ không hợp lệ (NaN) → câu không giờ", () => {
    expect(lockMessage("login", Number.NaN)).toBe(e.loginLocked)
  })
})
