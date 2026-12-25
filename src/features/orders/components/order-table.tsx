import { Link } from "react-router"

import { orderDetailPath } from "@/app/paths"
import { UpdatedAt } from "@/components/patterns/updated-at"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatVnd } from "@/lib/money"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

import {
  paymentDueView,
  paymentMethodLabel,
  paymentStatusLabel,
} from "../lib/order-display"
import type { OrderListItem } from "../lib/types"
import { OrderBadges } from "./order-badges"

/** Dưới 768px mỗi đơn thành một thẻ xếp dọc. */
const ROW_NARROW =
  "max-md:flex max-md:h-auto max-md:flex-col max-md:gap-1 max-md:py-3"
const WIDE_ONLY = "max-xl:hidden"
/** 768–1023px không đủ chỗ cho cột thanh toán: tình trạng trả tiền xuống dưới tổng tiền. */
const NO_ROOM = "md:max-lg:hidden"

function OrderRow({
  order,
  now,
  linkState,
}: {
  order: OrderListItem
  now: Date
  linkState: unknown
}) {
  const due = paymentDueView({ ...order, dueAt: order.paymentDueAt }, now)
  const paymentText =
    due?.label ?? paymentStatusLabel(order.paymentStatus, order.paymentMethod)
  const paymentClass = cn(
    "text-caption",
    due?.overdue ? "text-warning-fg" : "text-ink-2"
  )
  return (
    <TableRow className={cn("h-14", ROW_NARROW)}>
      <TableCell>
        <Link
          to={orderDetailPath(order.id)}
          state={linkState}
          className="rounded-sm text-body-strong text-ink underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {order.code}
        </Link>
      </TableCell>
      {/* Cột tên lấy phần rộng còn lại; tên dài cắt "…" thay vì đẩy cột khác. */}
      <TableCell className="md:w-full md:max-w-0">
        <span
          title={order.recipientName}
          className="block truncate max-md:whitespace-normal"
        >
          {order.recipientName}
        </span>
        <span className="block text-caption text-ink-2 tabular-nums">
          {order.phone}
        </span>
      </TableCell>
      <TableCell className="tabular-nums md:text-right">
        {formatVnd(order.grandTotal)}
        <span className={cn("hidden md:max-lg:block", paymentClass)}>
          {paymentText}
        </span>
      </TableCell>
      <TableCell className={cn("md:whitespace-nowrap", NO_ROOM)}>
        <span className="block">{paymentMethodLabel(order.paymentMethod)}</span>
        <span className={cn("block", paymentClass)}>{paymentText}</span>
      </TableCell>
      <TableCell>
        <OrderBadges order={order} />
      </TableCell>
      <TableCell className={cn("text-right", WIDE_ONLY)}>
        <UpdatedAt iso={order.createdAt} now={now} />
      </TableCell>
    </TableRow>
  )
}

/** Bảng đơn hàng (DESIGN.md 2.13). `busy`: đang hiện dữ liệu của trang trước nên khoá thao tác trong bảng. */
export function OrderTable({
  orders,
  linkState,
  busy = false,
}: {
  orders: readonly OrderListItem[]
  linkState: unknown
  busy?: boolean
}) {
  const now = new Date()
  const columns = t.orders.columns
  return (
    <div
      inert={busy}
      className={cn("transition-opacity", busy && "opacity-60")}
    >
      <Table aria-label={t.orders.tableLabel}>
        <TableHeader className="max-md:sr-only">
          <TableRow className="border-t-0 hover:bg-transparent">
            <TableHead>{columns.code}</TableHead>
            <TableHead>{columns.customer}</TableHead>
            <TableHead className="text-right">{columns.total}</TableHead>
            <TableHead className={NO_ROOM}>{columns.payment}</TableHead>
            <TableHead>{columns.status}</TableHead>
            <TableHead className={cn("text-right", WIDE_ONLY)}>
              {columns.createdAt}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <OrderRow
              key={order.id}
              order={order}
              now={now}
              linkState={linkState}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function OrderTableSkeleton() {
  return (
    <div
      role="status"
      aria-label={t.common.loading}
      className="overflow-hidden rounded-lg border border-hairline"
    >
      <div className="h-10 bg-surface-2" />
      {Array.from({ length: 8 }, (_, i) => (
        <div
          key={i}
          className="flex h-14 items-center gap-6 border-t border-hairline px-3"
        >
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-36 max-w-1/3" />
          <Skeleton className="ml-auto hidden h-4 w-20 md:block" />
          <Skeleton className="h-5 w-24 rounded-pill max-md:ml-auto" />
        </div>
      ))}
    </div>
  )
}
