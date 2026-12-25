import { t } from "@/locales"

import { usePendingOrderCount } from "../api/use-pending-order-count"
import { pendingBadgeText } from "../lib/pending-poll"

/** Số đơn chờ ở mục "Đơn hàng" của thanh bên; thanh bên thu gọn thì nằm góc icon. Không tải được thì giữ số cũ. */
export function PendingOrderBadge() {
  const text = pendingBadgeText(usePendingOrderCount())
  if (text === null) return null
  return (
    <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-pill bg-warning-bg px-1.5 text-caption text-warning-fg tabular-nums max-lg:absolute max-lg:-top-2 max-lg:-right-2.5">
      <span aria-hidden>{text}</span>
      <span className="sr-only">, {t.nav.pendingOrders(text)}</span>
    </span>
  )
}
