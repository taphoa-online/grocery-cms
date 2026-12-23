import { PASSWORD_MAX } from "./login-form"
import type { ChangePasswordBody } from "./types"

export type PasswordValues = {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}
export type PasswordField = keyof PasswordValues
export type PasswordFieldError =
  "required" | "tooShort" | "tooLong" | "mismatch"

export const NEW_PASSWORD_MIN = 8

/** Thứ tự ô trên form — focus ô lỗi đầu theo thứ tự này. */
export const PASSWORD_FIELDS = [
  "currentPassword",
  "newPassword",
  "confirmPassword",
] as const satisfies readonly PasswordField[]

/**
 * Kiểm sớm form đổi mật khẩu (data-model §4). Mật khẩu không cắt khoảng trắng; độ dài đếm theo đơn vị UTF-16
 * như backend. "Mật khẩu mới phải khác mật khẩu hiện tại" để backend quyết định (`AUTH_PASSWORD_UNCHANGED`).
 */
export function validatePasswordForm(
  values: PasswordValues
): Partial<Record<PasswordField, PasswordFieldError>> {
  const errors: Partial<Record<PasswordField, PasswordFieldError>> = {}
  const { currentPassword, newPassword, confirmPassword } = values

  if (currentPassword === "") errors.currentPassword = "required"
  else if (currentPassword.length > PASSWORD_MAX)
    errors.currentPassword = "tooLong"

  if (newPassword === "") errors.newPassword = "required"
  else if (newPassword.length < NEW_PASSWORD_MIN)
    errors.newPassword = "tooShort"
  else if (newPassword.length > PASSWORD_MAX) errors.newPassword = "tooLong"

  if (confirmPassword === "") errors.confirmPassword = "required"
  else if (confirmPassword !== newPassword) errors.confirmPassword = "mismatch"
  return errors
}

/** Body gửi đổi mật khẩu: nguyên văn, không gửi ô nhập lại. */
export function buildChangePasswordBody(
  values: PasswordValues
): ChangePasswordBody {
  return {
    currentPassword: values.currentPassword,
    newPassword: values.newPassword,
  }
}
