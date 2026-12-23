import type { LoginBody } from "./types"

export type LoginValues = { email: string; password: string }
export type LoginField = keyof LoginValues
export type LoginFieldError = "required" | "invalidEmail" | "tooLong"

export const EMAIL_MAX = 254
export const PASSWORD_MAX = 128

/** Dạng `x@y`, không khoảng trắng — không chặt hơn backend (backend là nơi quyết định). */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+$/

/** Cắt khoảng trắng hai đầu (cả tab, khoảng trắng không ngắt). Chữ thường do backend lo. */
export function normalizeEmail(raw: string | null | undefined): string {
  return (raw ?? "").trim()
}

/** Kiểm sớm trước khi gửi (FR-002). Độ dài đếm theo đơn vị UTF-16 như backend. */
export function validateLoginForm(
  values: LoginValues
): Partial<Record<LoginField, LoginFieldError>> {
  const errors: Partial<Record<LoginField, LoginFieldError>> = {}
  const email = normalizeEmail(values.email)
  if (email === "") errors.email = "required"
  else if (email.length > EMAIL_MAX) errors.email = "tooLong"
  else if (!EMAIL_SHAPE.test(email)) errors.email = "invalidEmail"

  if (values.password === "") errors.password = "required"
  else if (values.password.length > PASSWORD_MAX) errors.password = "tooLong"
  return errors
}

/** Body gửi đăng nhập: email đã cắt khoảng trắng, mật khẩu nguyên văn (FR-003). */
export function buildLoginBody(values: LoginValues): LoginBody {
  return { email: normalizeEmail(values.email), password: values.password }
}
