/** Bộ câu lỗi: câu mặc định + câu theo từng `code` (lấy từ t.errors). */
export type ErrorMessages = {
  fallback: string
  byCode: Readonly<Record<string, string>>
}

/**
 * Câu thông báo cho người dùng theo `code` lỗi. `code` lạ, rỗng hoặc thiếu → câu mặc định.
 * Không bao giờ dùng `detail` của backend làm câu hiển thị (câu chữ backend có thể đổi).
 */
export function getErrorMessage(
  code: string | null | undefined,
  messages: ErrorMessages
): string {
  if (!code) return messages.fallback
  return Object.hasOwn(messages.byCode, code)
    ? messages.byCode[code]
    : messages.fallback
}
