import { formatUpdatedAt } from "@/lib/datetime"
import { t } from "@/locales"

import type { AdminOrder, OrderEvent, PaymentMethod } from "./types"

export type Tone = "success" | "warning" | "info" | "neutral"

const STATUS_TONES: Readonly<Record<string, Tone>> = {
  PENDING: "warning",
  CONFIRMED: "info",
  SHIPPING: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
}

/** Tra chữ theo mã của máy chủ; mã lạ (backend mới hơn CMS) → `fallback`. */
function lookup(
  texts: Readonly<Record<string, string>>,
  key: string,
  fallback: string
): string {
  return Object.hasOwn(texts, key) ? texts[key] : fallback
}

export function orderStatusView(status: string): { label: string; tone: Tone } {
  return Object.hasOwn(STATUS_TONES, status)
    ? {
        label: lookup(t.orders.statuses, status, t.orders.unknown),
        tone: STATUS_TONES[status],
      }
    : { label: t.orders.unknown, tone: "neutral" }
}

/** Chưa trả tiền: COD là bình thường (thu khi giao), chuyển khoản là đang chờ. */
export function paymentStatusLabel(
  status: string,
  method: PaymentMethod
): string {
  if (status === "PENDING" && method === "COD")
    return t.orders.collectOnDelivery
  return lookup(t.orders.paymentStatuses, status, t.orders.unknown)
}

export function paymentMethodLabel(method: string): string {
  return lookup(t.orders.paymentMethods, method, t.orders.unknown)
}

/** Hạn chuyển khoản, chỉ khi đơn còn chờ tiền. Đúng giờ hạn đã tính là quá hạn. */
export function paymentDueView(
  order: { status: string; paymentStatus: string; dueAt: string | null },
  now: Date
): { overdue: boolean; label: string } | null {
  if (order.status !== "PENDING" || order.paymentStatus !== "PENDING")
    return null
  const due = formatUpdatedAt(order.dueAt, now)
  if (!due || !order.dueAt) return null
  return Date.parse(order.dueAt) <= now.getTime()
    ? { overdue: true, label: t.orders.overdue }
    : { overdue: false, label: t.orders.dueAt(due.full) }
}

/** Một dòng lịch sử: việc gì, ai làm, ghi chú (lý do huỷ hoặc mã giao dịch). */
export function historyEntryView(
  entry: Pick<OrderEvent, "actor" | "adminName" | "reason"> & { event: string }
): { title: string; actor: string; note: string | null } {
  const { events, actors, noteLabels } = t.orders.history
  const actor =
    entry.actor === "ADMIN" && entry.adminName
      ? entry.adminName
      : lookup(actors, entry.actor, t.orders.unknown)
  return {
    title: lookup(events, entry.event, t.orders.unknown),
    actor,
    note: entry.reason
      ? `${lookup(noteLabels, entry.event, t.orders.history.note)}: ${entry.reason}`
      : null,
  }
}

export function fullAddress(
  order: Pick<AdminOrder, "addressLine" | "ward" | "province">
): string {
  return [order.addressLine, order.ward, order.province]
    .filter(Boolean)
    .join(", ")
}
