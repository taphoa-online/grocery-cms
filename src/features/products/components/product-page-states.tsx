import { Link, type To } from "react-router"

import { paths } from "@/app/paths"
import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/patterns/empty-state"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isApiError } from "@/lib/api/api-error"
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { t } from "@/locales"

import { mapProductError } from "../lib/product-errors"
import { BackToList } from "./product-form"

/** Các trạng thái chưa có form của trang tạo và sửa (contracts/ui-states.md mục 2). */

export function ProductFormSkeleton({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <div
        role="status"
        aria-label={t.common.loading}
        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]"
      >
        <Skeleton className="h-96 rounded-lg" />
        <Skeleton className="h-40 rounded-lg" />
      </div>
    </>
  )
}

export function ProductLoadError({
  title,
  message,
  error,
  backTo,
  onRetry,
}: {
  title: string
  /** Bỏ trống → câu theo lỗi tải sản phẩm. */
  message?: string
  error: unknown
  backTo: To
  onRetry: () => void
}) {
  const { decision } = mapProductError(toApiErrorLike(error), "load")
  // Hết phiên: app đang chuyển sang trang đăng nhập.
  if (decision.kind !== "banner") return null
  return (
    <>
      <BackToList to={backTo} />
      <PageHeader title={title} />
      <InlineBanner
        tone="danger"
        title={message ?? t.products.errors[decision.messageKey]}
        traceId={isApiError(error) ? error.traceId : null}
        action={
          <Button variant="secondary" size="sm" onClick={onRetry}>
            {t.common.retry}
          </Button>
        }
      />
    </>
  )
}

export function ProductGone({ backTo }: { backTo: To }) {
  return (
    <>
      <PageHeader title={t.products.gone.title} />
      <div role="alert">
        <EmptyState
          title={t.products.errors.notFound}
          description={t.products.gone.description}
          action={
            <Button asChild>
              <Link to={backTo}>{t.products.backToList}</Link>
            </Button>
          }
        />
      </div>
    </>
  )
}

export function NoCategoryYet({ backTo }: { backTo: To }) {
  return (
    <>
      <BackToList to={backTo} />
      <PageHeader title={t.products.form.titleCreate} />
      <EmptyState
        title={t.products.noCategory.title}
        description={t.products.noCategory.description}
        action={
          <Button asChild>
            <Link to={paths.categories}>{t.products.noCategory.action}</Link>
          </Button>
        }
      />
    </>
  )
}
