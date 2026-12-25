import { Badge } from "@/components/ui/badge"
import { t } from "@/locales"

import { orderStatusView } from "../lib/order-display"

/** Trạng thái đơn, thêm "Cần hoàn tiền" khi cửa hàng đang giữ tiền của đơn đã huỷ. */
export function OrderBadges({
  order,
}: {
  order: { status: string; needsRefund: boolean }
}) {
  const { label, tone } = orderStatusView(order.status)
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Badge tone={tone}>{label}</Badge>
      {order.needsRefund && <Badge tone="danger">{t.orders.needsRefund}</Badge>}
    </span>
  )
}
