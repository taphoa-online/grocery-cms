import { useEffect, useMemo, useRef, useState } from "react"
import { useLocation, useSearchParams } from "react-router"

import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/patterns/empty-state"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import { Pagination } from "@/components/patterns/pagination"
import { TopProgress } from "@/components/patterns/top-progress"
import { Button } from "@/components/ui/button"
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { clampPage, pageRange } from "@/lib/list-params"
import { formatNumber } from "@/lib/money"
import { t } from "@/locales"

import { useOrders } from "../api/use-orders"
import { OrderFilters } from "../components/order-filters"
import { OrderTable, OrderTableSkeleton } from "../components/order-table"
import { mapOrderError } from "../lib/order-errors"
import {
  changeOrderFilters,
  DEFAULT_ORDER_PARAMS,
  hasActiveOrderFilters,
  parseOrderListParams,
  toOrderSearchParams,
  type OrderListState,
} from "../lib/order-list-params"
import type { OrderListParams } from "../lib/types"

/**
 * Trang /orders (DESIGN.md 2.13). Bộ lọc và trang nằm trên đường dẫn; từ khoá nằm trong `state` của trang vì có thể là số
 * điện thoại khách: tải lại hoặc quay lại vẫn còn, nhưng không theo đường dẫn ra ngoài.
 */
export function OrdersPage() {
  const [search, setSearch] = useSearchParams()
  const { state } = useLocation()
  const params = useMemo(
    () => parseOrderListParams(search, state),
    [search, state]
  )
  const filtered = hasActiveOrderFilters(params)
  const linkState: OrderListState = {
    listSearch: toOrderSearchParams(params).toString(),
    q: params.q,
  }

  const list = useOrders(params)
  const { data, error, errorUpdatedAt, isPlaceholderData } = list
  // Tăng khi bấm "Xoá bộ lọc" để các ô bỏ cả chữ đang gõ dở.
  const [clearCount, setClearCount] = useState(0)
  const topRef = useRef<HTMLDivElement>(null)

  // Bộ lọc vừa yêu cầu: đường dẫn đổi trước khi trang vẽ lại, thao tác ngay sau đó không được dùng `params` cũ.
  const latestParams = useRef(params)
  useEffect(() => {
    latestParams.current = params
  }, [params])
  const go = (next: OrderListParams, options?: { replace: boolean }) => {
    if (next === latestParams.current) return
    latestParams.current = next
    setSearch(toOrderSearchParams(next), { ...options, state: { q: next.q } })
  }
  const clearFilters = () => {
    setClearCount((n) => n + 1)
    go(DEFAULT_ORDER_PARAMS)
  }

  // Trang vượt trang cuối (đường dẫn cũ): về trang cuối còn dữ liệu.
  const lastPage =
    data && !isPlaceholderData ? clampPage(params.page, data.totalPages) : null
  const outOfRange = lastPage !== null && lastPage !== params.page
  useEffect(() => {
    if (outOfRange)
      setSearch(toOrderSearchParams({ ...params, page: lastPage }), {
        replace: true,
        state: { q: params.q },
      })
  }, [outOfRange, lastPage, params, setSearch])

  // Tải lại nền lỗi nhưng còn dữ liệu cũ: giữ bảng, báo bằng toast.
  useEffect(() => {
    if (!error || data === undefined) return
    const decision = mapOrderError(toApiErrorLike(error), "load")
    if (decision.kind !== "none")
      notify.danger(t.orders.refreshFailed, {
        traceId: toApiErrorLike(error).traceId,
      })
    // Chỉ báo một lần cho mỗi lần lỗi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorUpdatedAt])

  const summary =
    data && !outOfRange
      ? (filtered ? t.orders.summaryFiltered : t.orders.summary)(
          formatNumber(data.totalItems)
        )
      : undefined
  const isEmptyShop = data?.totalItems === 0 && !filtered && !isPlaceholderData

  const content = () => {
    if (list.isPending || outOfRange) return <OrderTableSkeleton />
    if (!data) {
      const decision = mapOrderError(toApiErrorLike(error), "load")
      return (
        <InlineBanner
          tone="danger"
          title={
            t.orders.errors[
              decision.kind === "message" ? decision.messageKey : "loadFailed"
            ]
          }
          traceId={toApiErrorLike(error).traceId}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void list.refetch()}
            >
              {t.common.retry}
            </Button>
          }
        />
      )
    }
    if (isEmptyShop)
      return (
        <EmptyState
          title={t.orders.emptyTitle}
          description={t.orders.emptyDescription}
        />
      )
    const range = pageRange(data.page, data.size, data.items.length)
    return (
      <div className="flex flex-col gap-1">
        <div className="h-0.5">
          <TopProgress active={list.isFetching} />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            title={t.orders.noMatchTitle}
            description={t.orders.noMatchDescription}
            action={
              <Button variant="secondary" onClick={clearFilters}>
                {t.orders.filters.clear}
              </Button>
            }
          />
        ) : (
          <>
            <OrderTable
              orders={data.items}
              linkState={linkState}
              busy={isPlaceholderData}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-caption text-ink-2 tabular-nums">
                {t.orders.range(
                  formatNumber(range.from),
                  formatNumber(range.to),
                  formatNumber(data.totalItems)
                )}
              </p>
              <Pagination
                page={params.page}
                totalPages={data.totalPages}
                linkTo={(page) => ({
                  search: toOrderSearchParams({ ...params, page }).toString(),
                })}
                linkState={{ q: params.q }}
                onNavigate={() =>
                  topRef.current?.scrollIntoView?.({ block: "start" })
                }
              />
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div ref={topRef} className="scroll-mt-8">
      <PageHeader title={t.orders.title} description={summary} />
      {!isEmptyShop && (
        <OrderFilters
          key={clearCount}
          params={params}
          onChange={(change, options) =>
            go(changeOrderFilters(latestParams.current, change), options)
          }
          onClear={clearFilters}
        />
      )}
      {content()}
      <div role="status" aria-live="polite" className="sr-only">
        {isPlaceholderData ? "" : summary}
      </div>
    </div>
  )
}
