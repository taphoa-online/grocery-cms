import { useEffect, useMemo, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { PlusIcon } from "lucide-react"
import { Link, useSearchParams } from "react-router"

import { paths } from "@/app/paths"
import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/patterns/empty-state"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import { Pagination } from "@/components/patterns/pagination"
import { TopProgress } from "@/components/patterns/top-progress"
import { Button } from "@/components/ui/button"
import { useCategoryTree } from "@/features/categories/api/use-category-tree"
import { isApiError } from "@/lib/api/api-error"
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { clampPage, pageRange } from "@/lib/list-params"
import { formatNumber } from "@/lib/money"
import { t } from "@/locales"

import { productKeys } from "../api/product-keys"
import { useToggleProductVisibility } from "../api/use-product-mutations"
import { useProducts } from "../api/use-products"
import {
  ProductFilters,
  type CategoryFilterState,
} from "../components/product-filters"
import { DeleteProductDialog } from "../components/delete-product-dialog"
import { ProductRowMenu } from "../components/product-row-menu"
import { ProductTable } from "../components/product-table"
import { ProductTableSkeleton } from "../components/product-table-skeleton"
import { StockDialog } from "../components/stock-dialog"
import { buildCategoryIndex, categoryOptions } from "../lib/product-display"
import { mapProductError } from "../lib/product-errors"
import {
  changeFilters,
  DEFAULT_LIST_PARAMS,
  hasActiveFilters,
  parseListParams,
  toSearchParams,
} from "../lib/product-list-params"
import type { ListParams, ProductListItem } from "../lib/types"

const traceIdOf = (error: unknown) => (isApiError(error) ? error.traceId : null)

function loadErrorTitle(error: unknown): string {
  const { decision } = mapProductError(toApiErrorLike(error), "load")
  return decision.kind === "banner"
    ? t.products.errors[decision.messageKey]
    : t.products.errors.loadFailed
}

/** Trang /products (contracts/ui-states.md mục 1). Bộ lọc, từ khoá và trang nằm hết trên đường dẫn. */
export function ProductsPage() {
  const [search, setSearch] = useSearchParams()
  const params = useMemo(() => parseListParams(search), [search])
  const filtered = hasActiveFilters(params)
  const listSearch = toSearchParams(params).toString()
  const linkState = { listSearch }

  const list = useProducts(params)
  const { data, error, errorUpdatedAt, isPlaceholderData } = list
  const tree = useCategoryTree()
  const index = useMemo(
    () => (tree.data ? buildCategoryIndex(tree.data) : null),
    [tree.data]
  )
  const categories: CategoryFilterState = tree.data
    ? { status: "ready", options: categoryOptions(tree.data) }
    : tree.isError
      ? { status: "error", onRetry: () => void tree.refetch() }
      : { status: "loading" }

  // Tăng khi bấm "Xoá bộ lọc" để ô tìm bỏ cả chữ đang gõ dở chưa kịp gửi.
  const [clearCount, setClearCount] = useState(0)
  const topRef = useRef<HTMLDivElement>(null)

  // Dòng vừa lưu ở trang sửa được làm nổi bật một lần (FR-019).
  const queryClient = useQueryClient()
  const [flashId, setFlashId] = useState<number | null>(
    () => queryClient.getQueryData<number>(productKeys.lastSaved()) ?? null
  )
  useEffect(() => {
    queryClient.removeQueries({ queryKey: productKeys.lastSaved() })
  }, [queryClient])
  const [dialog, setDialog] = useState<{
    kind: "stock" | "delete"
    product: ProductListItem
  } | null>(null)
  const closeDialog = () => setDialog(null)
  /** Sản phẩm vừa bị người khác xoá: danh sách đã được tải lại, chỉ cần báo. */
  const onGone = (traceId: string | null) => {
    closeDialog()
    notify.danger(t.products.errors.notFound, { traceId })
  }
  const toggleVisibility = useToggleProductVisibility(setFlashId)

  // Bộ lọc vừa yêu cầu: đường dẫn đổi trước khi trang vẽ lại, thao tác ngay sau đó không được dùng `params` cũ.
  const latestParams = useRef(params)
  useEffect(() => {
    latestParams.current = params
  }, [params])
  const go = (next: ListParams, options?: { replace: boolean }) => {
    if (next === latestParams.current) return
    latestParams.current = next
    setSearch(toSearchParams(next), options)
  }
  const clearFilters = () => {
    setClearCount((n) => n + 1)
    go(DEFAULT_LIST_PARAMS)
  }

  // Trang vượt trang cuối (đường dẫn cũ, vừa có người xoá): về trang cuối còn dữ liệu.
  const lastPage =
    data && !isPlaceholderData ? clampPage(params.page, data.totalPages) : null
  const outOfRange = lastPage !== null && lastPage !== params.page
  useEffect(() => {
    if (outOfRange)
      setSearch(toSearchParams({ ...params, page: lastPage }), {
        replace: true,
      })
  }, [outOfRange, lastPage, params, setSearch])

  // Tải lại nền lỗi nhưng còn dữ liệu cũ: giữ bảng, báo bằng toast.
  useEffect(() => {
    if (!error || data === undefined) return
    const { decision } = mapProductError(toApiErrorLike(error), "load")
    if (decision.kind !== "none")
      notify.danger(t.products.refreshFailed, { traceId: traceIdOf(error) })
    // Chỉ báo một lần cho mỗi lần lỗi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorUpdatedAt])

  const summary =
    data && !outOfRange
      ? filtered
        ? t.products.summaryFiltered(formatNumber(data.totalItems))
        : t.products.summary(formatNumber(data.totalItems))
      : undefined
  const isEmptyShop = data?.totalItems === 0 && !filtered && !isPlaceholderData

  const addButton = (
    <Button asChild>
      <Link to={paths.productNew} state={linkState}>
        <PlusIcon aria-hidden />
        {t.products.add}
      </Link>
    </Button>
  )

  const content = () => {
    if (list.isPending || outOfRange) return <ProductTableSkeleton />
    if (!data)
      return (
        <InlineBanner
          tone="danger"
          title={loadErrorTitle(error)}
          traceId={traceIdOf(error)}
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
    if (isEmptyShop)
      return (
        <EmptyState
          title={t.products.emptyTitle}
          description={t.products.emptyDescription}
          action={addButton}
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
            title={t.products.noMatchTitle}
            description={t.products.noMatchDescription}
            action={
              <Button variant="secondary" onClick={clearFilters}>
                {t.products.filters.clear}
              </Button>
            }
          />
        ) : (
          <>
            <ProductTable
              products={data.items}
              index={index}
              linkState={linkState}
              busy={isPlaceholderData}
              flashId={isPlaceholderData ? null : flashId}
              onFlashEnd={() => setFlashId(null)}
              renderActions={(product) => (
                <ProductRowMenu
                  product={product}
                  linkState={linkState}
                  onEditStock={(p) => setDialog({ kind: "stock", product: p })}
                  onToggleVisibility={toggleVisibility}
                  onDelete={(p) => setDialog({ kind: "delete", product: p })}
                />
              )}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-caption text-ink-2 tabular-nums">
                {t.products.range(
                  formatNumber(range.from),
                  formatNumber(range.to),
                  formatNumber(data.totalItems)
                )}
              </p>
              <Pagination
                page={params.page}
                totalPages={data.totalPages}
                linkTo={(page) => ({
                  search: toSearchParams({ ...params, page }).toString(),
                })}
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
      <PageHeader
        title={t.products.title}
        description={summary}
        actions={isEmptyShop ? undefined : addButton}
      />
      {!isEmptyShop && (
        <ProductFilters
          key={clearCount}
          params={params}
          categories={categories}
          onChange={(change, options) =>
            go(changeFilters(latestParams.current, change), options)
          }
          onClear={clearFilters}
        />
      )}
      {content()}
      {dialog?.kind === "stock" && (
        <StockDialog
          product={dialog.product}
          onClose={closeDialog}
          onSaved={() => setFlashId(dialog.product.id)}
          onGone={onGone}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteProductDialog
          product={dialog.product}
          onClose={closeDialog}
          onGone={onGone}
        />
      )}
      <div role="status" aria-live="polite" className="sr-only">
        {isPlaceholderData ? "" : summary}
      </div>
    </div>
  )
}
