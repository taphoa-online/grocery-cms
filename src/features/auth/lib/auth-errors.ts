import {
  CLIENT_ERROR_CODES,
  isApiError,
  type ApiError,
} from "@/lib/api/api-error"
import { getErrorMessage } from "@/lib/error-message"
import { t } from "@/locales"

import { computeLockUntil } from "./lockout"
import { PASSWORD_FIELDS } from "./password-form"

/** Phần của ApiError mà map lỗi đăng nhập cần (dễ dựng trong test). */
export type AuthErrorLike = Pick<
  ApiError,
  "status" | "code" | "fieldErrors" | "traceId"
> & { retryAfterSeconds?: number | null }

/** Lỗi bất kỳ từ mutation → AuthErrorLike; không phải ApiError (lỗi lập trình) coi như UNKNOWN. */
export function toAuthErrorLike(error: unknown): AuthErrorLike {
  if (isApiError(error)) return error
  return {
    status: 0,
    code: CLIENT_ERROR_CODES.unknown,
    fieldErrors: [],
    traceId: null,
    retryAfterSeconds: null,
  }
}

/** Cách hiển thị một lỗi trên form đăng nhập / đổi mật khẩu (specs 002 data-model §5). */
export type AuthErrorDecision =
  /** Không hiện gì (phiên đã kết thúc, trang đã chuyển). */
  | { kind: "none" }
  /** Lỗi dưới ô: câu theo từng ô, focus ô lỗi đầu, ô cần xoá. */
  | {
      kind: "fields"
      fields: Partial<Record<string, string>>
      focus: string
      clear: string[]
    }
  /** Tạm khoá: giờ mở khoá (null khi thiếu Retry-After). */
  | {
      kind: "locked"
      until: number | null
      traceId: string | null
      clear: string[]
    }
  | {
      kind: "banner"
      tone: "danger" | "warning"
      message: string
      traceId: string | null
      clear: string[]
      focus: string | null
    }

const LOGIN_FIELDS = ["email", "password"] as const

function banner(
  message: string,
  traceId: string | null,
  extra: { clear?: string[]; focus?: string | null } = {}
): AuthErrorDecision {
  return {
    kind: "banner",
    tone: "danger",
    message,
    traceId,
    clear: extra.clear ?? [],
    focus: extra.focus ?? null,
  }
}

/** Lỗi theo trường của VALIDATION_FAILED → quyết định "fields"; không ô nào khớp form → null. */
export function fieldDecision(
  error: AuthErrorLike,
  formFields: readonly string[]
): AuthErrorDecision | null {
  const fields: Partial<Record<string, string>> = {}
  for (const item of error.fieldErrors) {
    if (formFields.includes(item.field) && fields[item.field] === undefined)
      fields[item.field] = item.message ?? t.auth.fieldErrors.server
  }
  const focus = formFields.find((field) => fields[field] !== undefined)
  return focus === undefined
    ? null
    : { kind: "fields", fields, focus, clear: [] }
}

/** Lỗi đăng nhập → cách hiển thị (contracts/ui-states.md "Đăng nhập"). Rẽ nhánh theo `code`, không theo `detail`. */
export function mapLoginError(
  error: AuthErrorLike,
  receivedAt: number
): AuthErrorDecision {
  switch (error.code) {
    case "SESSION_ENDED":
      return { kind: "none" }
    case "VALIDATION_FAILED":
      return (
        fieldDecision(error, LOGIN_FIELDS) ??
        banner(t.auth.errors.validationFailed, error.traceId)
      )
    case "AUTH_LOGIN_LOCKED":
      return {
        kind: "locked",
        until: computeLockUntil(error.retryAfterSeconds ?? null, receivedAt),
        traceId: error.traceId,
        clear: ["password"],
      }
    case "AUTH_INVALID_CREDENTIALS":
      return banner(t.auth.errors.invalidCredentials, error.traceId, {
        clear: ["password"],
        focus: "password",
      })
    default:
      return banner(getErrorMessage(error.code, t.errors), error.traceId)
  }
}

/** Lỗi đổi mật khẩu → cách hiển thị (contracts/ui-states.md "Đổi mật khẩu"). */
export function mapPasswordError(
  error: AuthErrorLike,
  receivedAt: number
): AuthErrorDecision {
  switch (error.code) {
    case "SESSION_ENDED":
      return { kind: "none" }
    case "VALIDATION_FAILED":
      return (
        fieldDecision(error, PASSWORD_FIELDS) ??
        banner(t.auth.errors.validationFailed, error.traceId)
      )
    case "AUTH_CURRENT_PASSWORD_INCORRECT":
      return {
        kind: "fields",
        fields: {
          currentPassword: t.auth.fieldErrors.currentPasswordIncorrect,
        },
        focus: "currentPassword",
        clear: ["currentPassword"],
      }
    case "AUTH_PASSWORD_UNCHANGED":
      return {
        kind: "fields",
        fields: { newPassword: t.auth.fieldErrors.passwordUnchanged },
        focus: "newPassword",
        clear: [],
      }
    case "AUTH_LOGIN_LOCKED":
      return {
        kind: "locked",
        until: computeLockUntil(error.retryAfterSeconds ?? null, receivedAt),
        traceId: error.traceId,
        clear: ["currentPassword"],
      }
    default:
      return banner(getErrorMessage(error.code, t.errors), error.traceId)
  }
}
