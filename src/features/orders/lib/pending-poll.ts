export const PENDING_POLL_MS = 60_000

/** Bằng tuổi thẻ truy cập: quá mốc này, gọi API sẽ tự gia hạn và giữ phiên sống dù không ai dùng máy. */
export const PENDING_IDLE_MS = 5 * 60_000

/** Có tải lại số đơn chờ không: tab đang hiện và vừa có thao tác. Đồng hồ lùi → coi như vừa thao tác. */
export function shouldPoll({
  now,
  lastInteractionAt,
  visible,
}: {
  now: number
  lastInteractionAt: number | null
  visible: boolean
}): boolean {
  return (
    visible &&
    lastInteractionAt !== null &&
    now - lastInteractionAt <= PENDING_IDLE_MS
  )
}

/** Số trên thanh bên: chưa có số hoặc không có đơn nào → `null` (ẩn); trên 99 → "99+". */
export function pendingBadgeText(count: number | undefined): string | null {
  if (count === undefined || !(count > 0)) return null
  return count > 99 ? "99+" : String(count)
}
