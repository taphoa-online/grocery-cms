import axios, { type InternalAxiosRequestConfig } from "axios"

import { ApiError } from "@/lib/api/api-error"
import { toApiErrorInfo } from "@/lib/api/problem"

/** Backend dùng lại mã này làm traceId nếu đúng dạng [A-Za-z0-9_-]{1,64} (TraceIdPolicy). */
export const REQUEST_ID_HEADER = "X-Request-Id"

/**
 * Request: gắn X-Request-Id để log backend và lỗi phía client cùng một mã tra cứu — kể cả khi mất
 * mạng (không có body từ backend). `generate` trả null thì bỏ qua, backend tự sinh mã.
 */
export function requestIdInterceptor(generate: () => string | null) {
  return (config: InternalAxiosRequestConfig) => {
    if (!config.headers.has(REQUEST_ID_HEADER)) {
      const id = generate()
      if (id) config.headers.set(REQUEST_ID_HEADER, id)
    }
    return config
  }
}

/**
 * Response lỗi: đổi mọi AxiosError thành ApiError để màn hình chỉ rẽ nhánh theo `code`.
 * Huỷ request (AbortSignal) giữ nguyên để TanStack Query nhận ra và bỏ qua.
 * Không log header/body (có thể chứa token, dữ liệu người dùng).
 */
export function apiErrorInterceptor(error: unknown): Promise<never> {
  if (axios.isCancel(error) || !axios.isAxiosError(error)) {
    return Promise.reject(error)
  }

  const sentId = error.config?.headers?.get(REQUEST_ID_HEADER)
  const info = toApiErrorInfo({
    status: error.response?.status,
    data: error.response?.data,
    transportCode: error.code,
    requestId: typeof sentId === "string" ? sentId : null,
    retryAfter: error.response?.headers?.["retry-after"],
  })
  return Promise.reject(new ApiError(info, { cause: error }))
}

/** crypto.randomUUID chỉ có trong secure context (https hoặc localhost); không có thì để backend sinh mã. */
export function randomRequestId(): string | null {
  return typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : null
}
