export const PROACTIVE_MAX_LEAD_MS = 60_000

/** Gia hạn lỗi tạm thời (mạng, 5xx) mà vẫn đăng nhập → kiểm lại sau chừng này. */
export const PROACTIVE_RETRY_MS = 30_000

/**
 * Bao lâu nữa (ms) thì kiểm gia hạn chủ động: trước lúc thẻ hết hạn một khoảng `lead = min(60 s, tuổi thẻ / 2)`
 * (research R5). Chặn ở nửa tuổi thẻ để thẻ ngắn (môi trường thử) không gia hạn liên tục. Đầu vào hỏng → null.
 */
export function proactiveRefreshDelayMs(input: {
  expiresAt: number
  lifetimeMs: number
  now: number
  maxLeadMs?: number
}): number | null {
  const { expiresAt, lifetimeMs, now } = input
  const maxLeadMs = input.maxLeadMs ?? PROACTIVE_MAX_LEAD_MS
  if ([expiresAt, lifetimeMs, now, maxLeadMs].some(Number.isNaN)) return null
  if (lifetimeMs <= 0) return 0
  const lead = Math.min(maxLeadMs, lifetimeMs / 2)
  return Math.max(0, expiresAt - lead - now)
}

/**
 * Có gia hạn chủ động không: người dùng gõ phím / bấm / chạm trong khoảng `idleWindowMs` (= tuổi thẻ) gần nhất
 * (Q2). Chưa tương tác → không. Đồng hồ lùi (tương tác "trong tương lai") → coi như vừa tương tác.
 */
export function shouldRefreshProactively(input: {
  now: number
  lastInteractionAt: number | null
  idleWindowMs: number
}): boolean {
  if (input.lastInteractionAt === null) return false
  return input.now - input.lastInteractionAt <= input.idleWindowMs
}
