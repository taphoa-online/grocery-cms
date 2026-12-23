/** Một lỗi theo trường (chỉ có khi 400 VALIDATION_FAILED), khớp `errors[]` của backend. */
export type FieldError = {
  field: string
  reason: string | null
  message: string | null
  params: Readonly<Record<string, unknown>>
}

/** Mã lỗi do client tự đặt khi không có body problem+json từ backend. */
export const CLIENT_ERROR_CODES = {
  network: "NETWORK_ERROR",
  timeout: "TIMEOUT",
  unexpectedResponse: "UNEXPECTED_RESPONSE",
  unknown: "UNKNOWN",
  /** Phiên đăng nhập đã kết thúc khi request đang chờ gia hạn: màn hình không báo lỗi (đã chuyển trang). */
  sessionEnded: "SESSION_ENDED",
} as const

export type ApiErrorInfo = {
  /** HTTP status; 0 khi không nhận được phản hồi (mất mạng, quá thời gian chờ). */
  status: number
  /** Mã ổn định để rẽ nhánh (backend hoặc CLIENT_ERROR_CODES). Không rẽ nhánh theo `detail`. */
  code: string
  title: string | null
  detail: string | null
  fieldErrors: readonly FieldError[]
  /** Mã tra cứu log để người dùng gửi khi báo lỗi. */
  traceId: string | null
  /** Số giây phải chờ (header `Retry-After`, vd. 429 tạm khoá đăng nhập); không có → null. */
  retryAfterSeconds?: number | null
}

/** Mọi lỗi gọi API đều được đổi thành ApiError (xem interceptors.ts). */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly title: string | null
  readonly detail: string | null
  readonly fieldErrors: readonly FieldError[]
  readonly traceId: string | null
  readonly retryAfterSeconds: number | null

  constructor(info: ApiErrorInfo, options?: { cause?: unknown }) {
    super(`${info.status} ${info.code}`, options)
    this.name = "ApiError"
    this.status = info.status
    this.code = info.code
    this.title = info.title
    this.detail = info.detail
    this.fieldErrors = info.fieldErrors
    this.traceId = info.traceId
    this.retryAfterSeconds = info.retryAfterSeconds ?? null
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError
}
