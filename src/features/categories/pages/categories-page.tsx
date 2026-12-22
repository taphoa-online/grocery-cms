import { useEffect } from "react"
import { PlusIcon } from "lucide-react"

import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/patterns/empty-state"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import { TopProgress } from "@/components/patterns/top-progress"
import { Button } from "@/components/ui/button"
import { isApiError } from "@/lib/api/api-error"
import { t } from "@/locales"

import { useCategoryTree } from "../api/use-category-tree"
import { CategoryTable } from "../components/category-table"
import { CategoryTableSkeleton } from "../components/category-table-skeleton"
import { summarizeTree } from "../lib/category-tree"
import { MAX_TOTAL } from "../lib/limits"

const traceIdOf = (error: unknown) => (isApiError(error) ? error.traceId : null)

/** Trang /categories: cây danh mục 2 cấp và 6 trạng thái (contracts/ui-states.md mục 5). */
export function CategoriesPage() {
  const query = useCategoryTree()
  const { data, error, isPending, isFetching, refetch, errorUpdatedAt } = query
  const hasData = data !== undefined
  const summary = hasData ? summarizeTree(data) : null

  // Tải lại nền lỗi nhưng còn dữ liệu cũ: giữ bảng, báo bằng toast (không thay bảng).
  useEffect(() => {
    if (error && hasData) {
      notify.danger(t.categories.refreshFailed, {
        traceId: traceIdOf(error),
      })
    }
    // Chỉ báo một lần cho mỗi lần lỗi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorUpdatedAt])

  return (
    <>
      <PageHeader
        title={t.categories.title}
        description={
          summary
            ? t.categories.summary(summary.total, MAX_TOTAL, summary.hidden)
            : undefined
        }
      />

      {isPending ? (
        <CategoryTableSkeleton />
      ) : !hasData ? (
        <InlineBanner
          tone="danger"
          title={t.categories.errors.loadFailed}
          traceId={traceIdOf(error)}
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
      ) : data.length === 0 ? (
        <EmptyState
          title={t.categories.emptyTitle}
          description={t.categories.emptyDescription}
          action={
            <Button>
              <PlusIcon aria-hidden />
              {t.categories.add}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-1">
          <div className="h-0.5">
            <TopProgress active={isFetching} />
          </div>
          <CategoryTable tree={data} />
        </div>
      )}
    </>
  )
}
