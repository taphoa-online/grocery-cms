import {
  CLIENT_ERROR_CODES,
  type ApiErrorInfo,
  type FieldError,
} from "@/lib/api/api-error"

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null
}

function toFieldErrors(value: unknown): FieldError[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item): FieldError[] => {
    if (!isRecord(item)) return []
    const field = stringOrNull(item.field)
    if (field === null) return []
    return [
      {
        field,
        reason: stringOrNull(item.reason),
        message: stringOrNull(item.message),
        params: isRecord(item.params) ? item.params : {},
      },
    ]
  })
}

/**
 * Đọc body lỗi (RFC 9457 + `code`, `errors`, `traceId` của backend) thành ApiErrorInfo.
 * `data` là body axios đã đọc: object khi là JSON, chuỗi khi là HTML/văn bản, rỗng khi không có body.
 * Không có `code` dạng chuỗi → UNEXPECTED_RESPONSE (vd. trang HTML 502 của proxy).
 * `requestId`: mã client đã gửi ở X-Request-Id, dùng khi body không có traceId.
 */
export function parseProblem(
  status: number,
  data: unknown,
  requestId: string | null = null
): ApiErrorInfo {
  const body = isRecord(data) ? data : {}
  const code = stringOrNull(body.code)

  return {
    status,
    code: code ?? CLIENT_ERROR_CODES.unexpectedResponse,
    title: code ? stringOrNull(body.title) : null,
    detail: code ? stringOrNull(body.detail) : null,
    fieldErrors: code ? toFieldErrors(body.errors) : [],
    traceId: stringOrNull(body.traceId) ?? requestId,
  }
}

/** Thông tin rút ra từ lỗi axios (interceptor làm việc này) để hàm dưới không phụ thuộc axios. */
export type HttpFailure = {
  /** HTTP status nếu có phản hồi. */
  status?: number
  data?: unknown
  /** `AxiosError.code`, vd. ERR_NETWORK, ECONNABORTED. */
  transportCode?: string
  requestId?: string | null
}

const TIMEOUT_CODES = new Set(["ECONNABORTED", "ETIMEDOUT"])

/** Lỗi gọi API bất kỳ → ApiErrorInfo. Có phản hồi thì đọc body; không có thì phân loại theo lỗi đường truyền. */
export function toApiErrorInfo(failure: HttpFailure): ApiErrorInfo {
  const requestId = failure.requestId ?? null

  if (typeof failure.status === "number" && failure.status > 0) {
    return parseProblem(failure.status, failure.data, requestId)
  }

  const code =
    failure.transportCode === "ERR_NETWORK"
      ? CLIENT_ERROR_CODES.network
      : failure.transportCode && TIMEOUT_CODES.has(failure.transportCode)
        ? CLIENT_ERROR_CODES.timeout
        : CLIENT_ERROR_CODES.unknown

  return {
    status: 0,
    code,
    title: null,
    detail: null,
    fieldErrors: [],
    traceId: requestId,
  }
}
