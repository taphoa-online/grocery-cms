import { normalizeEmail } from "./login-form"

/** Tạm khoá đăng nhập của một email (specs 002 data-model §3). Mất khi tải lại trang. */
export type LoginLock = {
  /** Email đã normalizeEmail lúc gửi; so khớp không phân biệt hoa thường. */
  email: string
  /** epoch ms = receivedAt + Retry-After × 1000; now >= until → hết khoá. */
  until: number
}

/** Giờ mở khoá tính từ lúc nhận phản hồi + số giây chờ (không đọc giờ trong câu chữ máy chủ). */
export function computeLockUntil(
  retryAfterSeconds: number | null,
  receivedAt: number
): number | null {
  if (
    retryAfterSeconds === null ||
    !Number.isFinite(retryAfterSeconds) ||
    retryAfterSeconds < 0
  )
    return null
  return receivedAt + retryAfterSeconds * 1000
}

/** Nút gửi có bị khoá với email đang nhập không. */
export function isLocked(
  lock: LoginLock | null,
  email: string,
  now: number
): boolean {
  if (!lock) return false
  const same =
    normalizeEmail(email).toLowerCase() ===
    normalizeEmail(lock.email).toLowerCase()
  return same && now < lock.until
}
