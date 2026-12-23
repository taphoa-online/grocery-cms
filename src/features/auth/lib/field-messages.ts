import { formatTimeOfDay } from "@/lib/datetime"
import { t } from "@/locales"

import type { LoginField, LoginFieldError } from "./login-form"
import type { PasswordField, PasswordFieldError } from "./password-form"

/** Lỗi kiểm sớm của form đăng nhập → câu dưới ô (contracts/ui-states.md "Lỗi kiểm sớm phía CMS"). */
export function loginFieldErrorText(
  field: LoginField,
  error: LoginFieldError
): string {
  const texts = t.auth.fieldErrors
  if (field === "email") {
    if (error === "required") return texts.emailRequired
    if (error === "tooLong") return texts.emailTooLong
    return texts.emailInvalid
  }
  return error === "required" ? texts.passwordRequired : texts.passwordTooLong
}

const PASSWORD_REQUIRED: Record<PasswordField, string> = {
  currentPassword: t.auth.fieldErrors.currentPasswordRequired,
  newPassword: t.auth.fieldErrors.newPasswordRequired,
  confirmPassword: t.auth.fieldErrors.confirmPasswordRequired,
}

/** Lỗi kiểm sớm của form đổi mật khẩu → câu dưới ô. */
export function passwordFieldErrorText(
  field: PasswordField,
  error: PasswordFieldError
): string {
  const texts = t.auth.fieldErrors
  switch (error) {
    case "required":
      return PASSWORD_REQUIRED[field]
    case "tooShort":
      return texts.newPasswordTooShort
    case "tooLong":
      return texts.passwordTooLong
    case "mismatch":
      return texts.mismatch
  }
}

/** Đổi bảng lỗi theo ô thành bảng câu, giữ thứ tự khoá. */
export function fieldErrorTexts<F extends string, E>(
  errors: Partial<Record<F, E>>,
  toText: (field: F, error: E) => string
): Partial<Record<F, string>> {
  const texts: Partial<Record<F, string>> = {}
  for (const [field, error] of Object.entries(errors) as [F, E | undefined][])
    if (error !== undefined) texts[field] = toText(field, error)
  return texts
}

/**
 * Câu banner tạm khoá (US4, US5 kịch bản 5). Có giờ mở khoá → "Thử lại lúc HH:mm" theo giờ Việt Nam; không có
 * (thiếu/sai Retry-After) → "Thử lại sau ít phút". Không đọc giờ trong câu chữ máy chủ.
 */
export function lockMessage(
  form: "login" | "password",
  until: number | null,
  timeZone?: string
): string {
  const errors = t.auth.errors
  const time = until === null ? null : formatTimeOfDay(until, timeZone)
  if (form === "login")
    return time ? errors.loginLockedUntil(time) : errors.loginLocked
  return time ? errors.passwordLockedUntil(time) : errors.passwordLocked
}
