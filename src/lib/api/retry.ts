import { CLIENT_ERROR_CODES, isApiError } from "@/lib/api/api-error"

export const MAX_QUERY_RETRIES = 2

const RETRIABLE_CODES = new Set<string>([
  CLIENT_ERROR_CODES.network,
  CLIENT_ERROR_CODES.timeout,
])

/**
 * Quyết định có gọi lại query (GET) không. Dùng cho `retry` của TanStack Query: lần quyết định đầu
 * failureCount = 0. Chỉ thử lại lỗi tạm thời (mất mạng, quá giờ, 5xx); không thử lại 4xx (gọi lại vẫn sai)
 * và lỗi không phải ApiError (lỗi lập trình). Mutation không dùng hàm này (mặc định không thử lại).
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES) return false
  if (!isApiError(error)) return false
  return error.status >= 500 || RETRIABLE_CODES.has(error.code)
}
