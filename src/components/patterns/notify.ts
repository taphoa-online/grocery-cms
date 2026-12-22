import { toast } from "sonner"

import { t } from "@/locales"

export type NotifyOptions = {
  description?: string
  /** Hiện "Mã tra cứu: …" dưới nội dung. */
  traceId?: string | null
  /** Nút hành động trong toast (vd. "Thử lại"). */
  action?: { label: string; onClick: () => void }
}

function describe({ description, traceId }: NotifyOptions) {
  const parts = [description, traceId ? t.common.traceId(traceId) : null]
  const text = parts.filter(Boolean).join("\n")
  return text || undefined
}

/**
 * Toast dùng chung (DESIGN.md 2.7). Component gọi `notify.*`, không gọi `sonner` trực tiếp, để đổi thư
 * viện chỉ sửa một chỗ. Toast lỗi không tự tắt (chờ người dùng đóng).
 */
export const notify = {
  success: (title: string, options: NotifyOptions = {}) =>
    toast.success(title, {
      description: describe(options),
      action: options.action,
    }),
  info: (title: string, options: NotifyOptions = {}) =>
    toast.info(title, {
      description: describe(options),
      action: options.action,
    }),
  danger: (title: string, options: NotifyOptions = {}) =>
    toast.error(title, {
      description: describe(options),
      action: options.action,
      duration: Infinity,
      closeButton: true,
    }),
}
