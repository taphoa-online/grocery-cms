import { CLIENT_ERROR_CODES, type FieldError } from "@/lib/api/api-error"
import type { ApiErrorLike } from "@/lib/api/to-api-error"

import type { ActionField, ActionFieldError, OrderErrorDecision } from "./types"

/** Mã lỗi backend của phần quản trị đơn hàng (../grocery-backend/docs/api/orders.md). */
export const ORDER_ERROR_CODES = {
  validationFailed: "VALIDATION_FAILED",
  notFound: "ORDER_NOT_FOUND",
  versionConflict: "ORDER_VERSION_CONFLICT",
  invalidTransition: "ORDER_INVALID_TRANSITION",
  forbidden: "AUTH_FORBIDDEN",
} as const

const UNCERTAIN_CODES = new Set<string>([
  CLIENT_ERROR_CODES.network,
  CLIENT_ERROR_CODES.timeout,
  CLIENT_ERROR_CODES.unexpectedResponse,
  CLIENT_ERROR_CODES.unknown,
])

function toFieldError({
  reason,
  params,
  message,
}: FieldError): ActionFieldError {
  if (reason === "REQUIRED") return { key: "required" }
  if (reason === "TOO_LONG" && typeof params.max === "number")
    return { key: "tooLong", max: params.max }
  return { key: "server", message }
}

/**
 * Lỗi API → cách hiển thị. Rẽ nhánh theo `code`. `field`: ô đang có trong hộp thao tác. Mất phản hồi hoặc 5xx có thể xảy
 * ra sau khi máy chủ đã ghi nên phải đọc lại đơn, không báo là chưa làm.
 */
export function mapOrderError(
  error: ApiErrorLike,
  op: "load" | "action",
  field: ActionField | null = null
): OrderErrorDecision {
  const traceId = error.traceId ?? null
  if (error.code === CLIENT_ERROR_CODES.sessionEnded) return { kind: "none" }
  if (error.code === ORDER_ERROR_CODES.notFound)
    return { kind: "gone", traceId }
  if (error.code === ORDER_ERROR_CODES.forbidden)
    return { kind: "message", messageKey: "forbidden", traceId }
  if (op === "load")
    return { kind: "message", messageKey: "loadFailed", traceId }

  if (
    error.code === ORDER_ERROR_CODES.versionConflict ||
    error.code === ORDER_ERROR_CODES.invalidTransition
  )
    return { kind: "reread", why: "conflict", traceId }
  if (error.code === ORDER_ERROR_CODES.validationFailed) {
    const found = error.fieldErrors.find((fe) => fe.field === field)
    if (found) return { kind: "field", error: toFieldError(found) }
  }
  if (error.status >= 500 || UNCERTAIN_CODES.has(error.code))
    return { kind: "reread", why: "uncertain", traceId }
  return { kind: "message", messageKey: "actionInvalid", traceId }
}
