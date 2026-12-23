import { isApiError } from "@/lib/api/api-error"

export type RefreshFailure = "retry" | "expired" | "no-session" | "transient"

/**
 * Lỗi của `/refresh` → loại (research R4). Chỉ 401 mới coi là mất phiên; mạng, quá giờ, 5xx, 403 CSRF và mã lạ
 * là lỗi tạm thời — không đăng xuất (FR-018).
 */
export function classifyRefreshFailure(error: unknown): RefreshFailure {
  if (!isApiError(error)) return "transient"
  if (error.status === 409)
    return error.code === "AUTH_REFRESH_RETRY" ? "retry" : "transient"
  if (error.status === 401)
    return error.code === "AUTH_SESSION_EXPIRED" ? "expired" : "no-session"
  return "transient"
}

export const REFRESH_RETRY_DELAY_MS = 300
export const REFRESH_MAX_RETRIES = 2

/** Sau 409 `AUTH_REFRESH_RETRY`: chờ ~300 ms rồi gia hạn lại, tối đa 2 lần (FR-015). */
export function refreshRetryDecision(
  retriesDone: number,
  max = REFRESH_MAX_RETRIES
): { retry: true; delayMs: number } | { retry: false } {
  const done = Math.max(0, retriesDone)
  return done < max
    ? { retry: true, delayMs: REFRESH_RETRY_DELAY_MS }
    : { retry: false }
}
