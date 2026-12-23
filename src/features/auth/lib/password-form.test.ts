import { describe, expect, it } from "vitest"

import {
  buildChangePasswordBody,
  validatePasswordForm,
  type PasswordValues,
} from "./password-form"

const ok: PasswordValues = {
  currentPassword: "cu-123",
  newPassword: "moi-12345",
  confirmPassword: "moi-12345",
}

describe("validatePasswordForm", () => {
  it("hợp lệ → không lỗi", () => {
    expect(validatePasswordForm(ok)).toEqual({})
  })

  it("cả ba ô rỗng → required cả ba", () => {
    expect(
      validatePasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      })
    ).toEqual({
      currentPassword: "required",
      newPassword: "required",
      confirmPassword: "required",
    })
  })

  it("mật khẩu chỉ có khoảng trắng vẫn tính (không cắt)", () => {
    const spaces = " ".repeat(8)
    expect(
      validatePasswordForm({
        currentPassword: " ",
        newPassword: spaces,
        confirmPassword: spaces,
      })
    ).toEqual({})
  })

  it("mật khẩu hiện tại: 128 ký tự hợp lệ, 129 → tooLong", () => {
    expect(
      validatePasswordForm({ ...ok, currentPassword: "a".repeat(128) })
    ).toEqual({})
    expect(
      validatePasswordForm({ ...ok, currentPassword: "a".repeat(129) })
    ).toEqual({ currentPassword: "tooLong" })
  })

  it.each([
    [7, { newPassword: "tooShort" }],
    [8, {}],
    [128, {}],
    [129, { newPassword: "tooLong" }],
  ])("mật khẩu mới dài %i → %j", (n, expected) => {
    const value = "a".repeat(n)
    expect(
      validatePasswordForm({
        ...ok,
        newPassword: value,
        confirmPassword: value,
      })
    ).toEqual(expected)
  })

  it("độ dài đếm theo đơn vị UTF-16: 4 emoji = 8 đơn vị → đủ", () => {
    const value = "😀".repeat(4)
    expect(
      validatePasswordForm({
        ...ok,
        newPassword: value,
        confirmPassword: value,
      })
    ).toEqual({})
  })

  it("nhập lại khác → mismatch", () => {
    expect(
      validatePasswordForm({ ...ok, confirmPassword: "moi-1234" })
    ).toEqual({ confirmPassword: "mismatch" })
  })

  it("nhập lại khác chỉ ở khoảng trắng cuối → mismatch", () => {
    expect(
      validatePasswordForm({ ...ok, confirmPassword: `${ok.newPassword} ` })
    ).toEqual({ confirmPassword: "mismatch" })
  })

  it("mật khẩu mới trùng mật khẩu hiện tại → không chặn (backend quyết định)", () => {
    expect(
      validatePasswordForm({
        currentPassword: "giong-nhau",
        newPassword: "giong-nhau",
        confirmPassword: "giong-nhau",
      })
    ).toEqual({})
  })
})

describe("buildChangePasswordBody", () => {
  it("chỉ gửi mật khẩu hiện tại và mới, nguyên văn", () => {
    expect(
      buildChangePasswordBody({
        currentPassword: " cu ",
        newPassword: " moi-12345 ",
        confirmPassword: " moi-12345 ",
      })
    ).toEqual({ currentPassword: " cu ", newPassword: " moi-12345 " })
  })
})
