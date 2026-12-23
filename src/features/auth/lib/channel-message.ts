/** Tin giữa các tab CMS cùng trình duyệt. Hiện chỉ có đăng xuất (Q3). */
export type AuthChannelMessage = { type: "logout" }

/** Lọc tin nhận qua kênh: chỉ nhận đúng dạng đã biết, còn lại bỏ qua (tab cũ / tab khác gửi rác). */
export function parseAuthChannelMessage(
  data: unknown
): AuthChannelMessage | null {
  if (typeof data !== "object" || data === null || Array.isArray(data))
    return null
  return (data as { type?: unknown }).type === "logout"
    ? { type: "logout" }
    : null
}
