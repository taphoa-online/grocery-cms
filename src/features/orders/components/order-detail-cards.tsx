import type { ReactNode } from "react"
import { Link } from "react-router"

import { productEditPath } from "@/app/paths"
import { Card } from "@/components/patterns/card"
import { ProductThumb } from "@/components/patterns/product-thumb"
import { formatUpdatedAt } from "@/lib/datetime"
import { formatNumber, formatVnd } from "@/lib/money"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

import {
  fullAddress,
  historyEntryView,
  paymentDueView,
  paymentMethodLabel,
  paymentStatusLabel,
} from "../lib/order-display"
import type { AdminOrder } from "../lib/types"

const texts = t.orders.detail
const LINK =
  "rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"

function Row({
  label,
  strong = false,
  children,
}: {
  label: string
  strong?: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex justify-between gap-4",
        strong ? "text-body-strong text-ink" : "text-body"
      )}
    >
      <dt className={cn("shrink-0", !strong && "text-ink-2")}>{label}</dt>
      <dd className="min-w-0 text-right wrap-break-word tabular-nums">
        {children}
      </dd>
    </div>
  )
}

/** Món và tiền: mọi số lấy nguyên từ máy chủ, CMS không tính lại. */
export function OrderItemsCard({ order }: { order: AdminOrder }) {
  return (
    <Card title={texts.items} description={texts.itemsNote}>
      <ul className="flex flex-col">
        {order.items.map((item) => (
          <li
            key={item.productId}
            className="flex items-center gap-x-3 gap-y-1 border-t border-hairline py-3 first:border-t-0 first:pt-0 max-md:flex-wrap"
          >
            <ProductThumb url={item.imageUrl} />
            <div className="min-w-0 flex-1">
              <Link
                to={productEditPath(item.productId)}
                className={cn(
                  LINK,
                  "text-body-strong wrap-break-word text-ink"
                )}
              >
                {item.name}
              </Link>
              <p className="text-caption text-ink-2">{item.sku}</p>
              <p className="text-caption text-ink-2 tabular-nums">
                {texts.unitPrice(
                  formatVnd(item.unitPrice),
                  formatNumber(item.quantity),
                  item.unit
                )}
              </p>
            </div>
            <span className="shrink-0 tabular-nums max-md:w-full max-md:text-right">
              {formatVnd(item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-1.5 border-t border-hairline pt-3">
        <Row label={texts.subtotal}>{formatVnd(order.subtotal)}</Row>
        {order.discountTotal > 0 && (
          <Row label={texts.discount}>-{formatVnd(order.discountTotal)}</Row>
        )}
        <Row label={texts.shippingFee}>{formatVnd(order.shippingFee)}</Row>
        <Row label={texts.grandTotal} strong>
          {formatVnd(order.grandTotal)}
        </Row>
      </dl>
    </Card>
  )
}

export function OrderRecipientCard({ order }: { order: AdminOrder }) {
  return (
    <Card title={texts.recipient}>
      <div className="flex flex-col gap-1 wrap-break-word">
        <p className="text-body-strong text-ink">{order.recipientName}</p>
        <p>
          <a
            href={`tel:${order.phone}`}
            className={cn(LINK, "text-primary tabular-nums")}
          >
            {order.phone}
          </a>
        </p>
        <p className="text-ink">{fullAddress(order)}</p>
        {order.note && (
          <div className="mt-2">
            <p className="text-caption text-ink-2">{texts.note}</p>
            <p className="whitespace-pre-line text-ink">{order.note}</p>
          </div>
        )}
      </div>
    </Card>
  )
}

export function OrderPaymentCard({
  order,
  now,
}: {
  order: AdminOrder
  now: Date
}) {
  const { payment } = order
  const due = paymentDueView(
    {
      status: order.status,
      paymentStatus: payment.status,
      dueAt: payment.dueAt,
    },
    now
  )
  const paidAt = formatUpdatedAt(payment.paidAt, now)
  const refundedAt = formatUpdatedAt(payment.refundedAt, now)
  return (
    <Card title={texts.payment}>
      <p className="text-body-strong text-ink">
        {paymentMethodLabel(payment.method)}
      </p>
      <p className="text-ink">
        {paymentStatusLabel(payment.status, payment.method)}
      </p>
      {due && (
        <p className={due.overdue ? "text-warning-fg" : "text-ink-2"}>
          {due.label}
        </p>
      )}
      <dl className="mt-3 flex flex-col gap-1.5">
        <Row label={texts.amount}>{formatVnd(payment.amount)}</Row>
        {payment.reference && (
          <Row label={texts.reference}>{payment.reference}</Row>
        )}
        {paidAt && <Row label={texts.paidAt}>{paidAt.full}</Row>}
        {refundedAt && <Row label={texts.refundedAt}>{refundedAt.full}</Row>}
      </dl>
    </Card>
  )
}

export function OrderHistoryCard({
  order,
  now,
}: {
  order: AdminOrder
  now: Date
}) {
  return (
    <Card title={t.orders.history.title}>
      <ol className="flex flex-col gap-3">
        {order.history.map((entry, i) => {
          const { title, actor, note } = historyEntryView(entry)
          return (
            <li key={i} className="flex justify-between gap-4">
              <div className="min-w-0 wrap-break-word">
                <p className="text-body-strong text-ink">{title}</p>
                <p className="text-caption text-ink-2">{actor}</p>
                {note && <p className="text-ink">{note}</p>}
              </div>
              <time
                dateTime={entry.at}
                className="shrink-0 text-caption text-ink-2 tabular-nums"
              >
                {formatUpdatedAt(entry.at, now)?.full}
              </time>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
