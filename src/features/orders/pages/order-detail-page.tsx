import { useEffect, useState } from "react"
import { Link, useLocation, useParams } from "react-router"

import { paths } from "@/app/paths"
import { PageHeader } from "@/components/layout/page-header"
import { BackLink } from "@/components/patterns/back-link"
import { EmptyState } from "@/components/patterns/empty-state"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { formatUpdatedAt } from "@/lib/datetime"
import { parsePositiveInt } from "@/lib/list-params"
import { formatVnd } from "@/lib/money"
import { t } from "@/locales"
import { NotFoundPage } from "@/pages/not-found-page"

import { useOrder } from "../api/use-order"
import { OrderActionDialog } from "../components/order-action-dialog"
import { OrderBadges } from "../components/order-badges"
import {
  OrderHistoryCard,
  OrderItemsCard,
  OrderPaymentCard,
  OrderRecipientCard,
} from "../components/order-detail-cards"
import { orderActionButtons } from "../lib/order-actions"
import { mapOrderError } from "../lib/order-errors"
import { readOrderListState } from "../lib/order-list-params"
import type { OrderAction } from "../lib/types"

/** Trang /orders/:orderId (DESIGN.md 2.13). */
export function OrderDetailPage() {
  const id = parsePositiveInt(useParams().orderId)
  return id === null ? <NotFoundPage /> : <OrderDetail key={id} id={id} />
}

function OrderDetail({ id }: { id: number }) {
  const { state } = useLocation()
  const { listSearch, q } = readOrderListState(state)
  const back = {
    to: { pathname: paths.orders, search: listSearch },
    state: { q },
  }
  const { data: order, error, errorUpdatedAt, refetch } = useOrder(id)
  const [isGone, setIsGone] = useState(false)
  const [action, setAction] = useState<OrderAction | null>(null)
  const decision = error ? mapOrderError(toApiErrorLike(error), "load") : null

  // Tải lại nền lỗi nhưng còn đơn đang xem: giữ nguyên, báo bằng toast.
  useEffect(() => {
    if (order && decision?.kind === "message")
      notify.danger(t.orders.refreshFailed, { traceId: decision.traceId })
    // Chỉ báo một lần cho mỗi lần lỗi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorUpdatedAt])

  if (isGone || decision?.kind === "gone")
    return (
      <>
        <PageHeader title={t.orders.gone.title} />
        <div role="alert">
          <EmptyState
            title={t.orders.gone.title}
            description={t.orders.gone.description}
            action={
              <Button asChild>
                <Link {...back}>{t.orders.backToList}</Link>
              </Button>
            }
          />
        </div>
      </>
    )

  const backLink = <BackLink {...back}>{t.orders.backToList}</BackLink>
  if (!order)
    return (
      <>
        {backLink}
        <PageHeader title={t.orders.detail.loadingTitle} />
        {decision?.kind === "message" ? (
          <InlineBanner
            tone="danger"
            title={t.orders.errors[decision.messageKey]}
            traceId={decision.traceId}
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void refetch()}
              >
                {t.common.retry}
              </Button>
            }
          />
        ) : (
          <div
            role="status"
            aria-label={t.common.loading}
            className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]"
          >
            <Skeleton className="h-96 rounded-lg" />
            <Skeleton className="h-40 rounded-lg" />
          </div>
        )}
      </>
    )

  const now = new Date()
  return (
    <>
      {backLink}
      <PageHeader
        title={t.orders.detail.title(order.code)}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <OrderBadges order={order} />
            {t.orders.detail.placedAt(
              formatUpdatedAt(order.createdAt, now)?.full ?? ""
            )}
          </span>
        }
        actions={orderActionButtons(order.allowedActions).map((button) => (
          <Button
            key={button.action}
            variant={button.variant}
            onClick={() => setAction(button.action)}
          >
            {t.orders.actions[button.action].button}
          </Button>
        ))}
      />
      {order.needsRefund && (
        <InlineBanner
          className="mb-4"
          tone="warning"
          title={t.orders.detail.refundBanner(formatVnd(order.payment.amount))}
        />
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4 max-lg:contents">
          <OrderItemsCard order={order} />
          <div className="max-lg:order-last">
            <OrderHistoryCard order={order} now={now} />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <OrderRecipientCard order={order} />
          <OrderPaymentCard order={order} now={now} />
        </div>
      </div>
      {action && (
        <OrderActionDialog
          action={action}
          order={order}
          onClose={() => setAction(null)}
          onGone={() => setIsGone(true)}
        />
      )}
    </>
  )
}
