import { useEffect, useId, useRef, useState } from "react"
import { useIsMutating } from "@tanstack/react-query"
import { PlusIcon } from "lucide-react"

import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/patterns/empty-state"
import { InlineBanner } from "@/components/patterns/inline-banner"
import { notify } from "@/components/patterns/notify"
import { TopProgress } from "@/components/patterns/top-progress"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { isApiError } from "@/lib/api/api-error"
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { t } from "@/locales"

import { categoryKeys } from "../api/category-keys"
import { useReorder, useToggleVisibility } from "../api/use-category-mutations"
import { useCategoryTree } from "../api/use-category-tree"
import { CategoryFormSheet } from "../components/category-form-sheet"
import { CategoryTable } from "../components/category-table"
import { CategoryTableSkeleton } from "../components/category-table-skeleton"
import { DeleteCategoryDialog } from "../components/delete-category-dialog"
import { HideCategoryDialog } from "../components/hide-category-dialog"
import type { RowActionHandlers } from "../components/row-actions-menu"
import { needsHideConfirmation } from "../lib/category-actions"
import { mapCategoryError } from "../lib/category-errors"
import { summarizeTree } from "../lib/category-tree"
import { MAX_TOTAL } from "../lib/limits"
import type { AdminCategory, FormMode } from "../lib/types"

const traceIdOf = (error: unknown) => (isApiError(error) ? error.traceId : null)

/** Tiêu đề khối lỗi tải cây theo mapCategoryError (vd. không đủ quyền → câu riêng). */
function loadErrorTitle(error: unknown): string {
  const { decision } = mapCategoryError(toApiErrorLike(error), "load")
  return decision.kind === "banner"
    ? t.categories.errors[decision.messageKey]
    : t.categories.errors.loadFailed
}

type SheetState = {
  /** Đổi mỗi lần mở để form khởi tạo lại từ đầu. */
  key: number
  mode: FormMode
  /** Bản danh mục đọc từ cây lúc mở khung sửa. */
  category?: AdminCategory
}

/**
 * Nút "Thêm danh mục" đầu trang. Đủ 500 thì khoá bằng `aria-disabled` (không dùng `disabled`) để vẫn focus,
 * hover được và đọc được lý do.
 */
function AddCategoryButton({
  atLimit,
  onClick,
}: {
  atLimit: boolean
  onClick: () => void
}) {
  const reasonId = useId()
  const button = (
    <Button
      aria-disabled={atLimit || undefined}
      aria-describedby={atLimit ? reasonId : undefined}
      onClick={atLimit ? undefined : onClick}
      className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
    >
      <PlusIcon aria-hidden />
      {t.categories.add}
    </Button>
  )
  if (!atLimit) return button
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent>{t.categories.addDisabledTotalLimit}</TooltipContent>
      </Tooltip>
      <span id={reasonId} className="sr-only">
        {t.categories.addDisabledTotalLimit}
      </span>
    </>
  )
}

/** Trang /categories: cây danh mục 2 cấp và 6 trạng thái (contracts/ui-states.md mục 5). */
export function CategoriesPage() {
  const query = useCategoryTree()
  const { data, error, isPending, isFetching, refetch, errorUpdatedAt } = query
  const hasData = data !== undefined
  const summary = hasData ? summarizeTree(data) : null

  const [sheet, setSheet] = useState<SheetState | null>(null)
  const [flashId, setFlashId] = useState<number | null>(null)
  const sheetKey = useRef(0)
  const [hideAsk, setHideAsk] = useState<{
    category: AdminCategory
    visibleChildCount: number
  } | null>(null)
  const toggleVisibility = useToggleVisibility(setFlashId)
  const [removing, setRemoving] = useState<AdminCategory | null>(null)
  // Câu "Đã chuyển … lên vị trí n trong …" cho trình đọc màn hình (DESIGN.md 2.5).
  const [announcement, setAnnouncement] = useState("")
  const reorder = useReorder(setAnnouncement)
  const reordering = useIsMutating({ mutationKey: categoryKeys.reorder() }) > 0

  const openCreate = (presetParentId: number | null) => {
    sheetKey.current += 1
    setSheet({
      key: sheetKey.current,
      mode: { kind: "create", presetParentId },
    })
  }

  const openEdit = (category: AdminCategory) => {
    sheetKey.current += 1
    setSheet({
      key: sheetKey.current,
      mode: {
        kind: "edit",
        id: category.id,
        version: category.version,
        slug: category.slug,
      },
      category,
    })
  }

  const handlers: RowActionHandlers = {
    onEdit: openEdit,
    onAddChild: (category) => openCreate(category.id),
    onToggleVisibility: (category, next) => {
      const ask = needsHideConfirmation(category, next)
      if (ask.confirm)
        setHideAsk({ category, visibleChildCount: ask.visibleChildCount })
      else toggleVisibility(category, next)
    },
    onMove: (category, direction) => reorder.moveStep(category.id, direction),
    onRemove: setRemoving,
  }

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
        actions={
          summary && summary.total > 0 ? (
            <AddCategoryButton
              atLimit={summary.atTotalLimit}
              onClick={() => openCreate(null)}
            />
          ) : undefined
        }
      />

      {isPending ? (
        <CategoryTableSkeleton />
      ) : !hasData ? (
        <InlineBanner
          tone="danger"
          title={loadErrorTitle(error)}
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
            <Button onClick={() => openCreate(null)}>
              <PlusIcon aria-hidden />
              {t.categories.add}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-1">
          <div className="h-0.5">
            <TopProgress active={isFetching || reordering} />
          </div>
          <CategoryTable
            tree={data}
            summary={summary ?? { total: 0, hidden: 0, atTotalLimit: false }}
            handlers={handlers}
            flashId={flashId}
            activeId={sheet?.mode.kind === "edit" ? sheet.mode.id : null}
            onFlashEnd={() => setFlashId(null)}
            onReorder={reorder.moveWithin}
          />
        </div>
      )}

      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {hideAsk && (
        <HideCategoryDialog
          name={hideAsk.category.name}
          visibleChildCount={hideAsk.visibleChildCount}
          onCancel={() => setHideAsk(null)}
          onConfirm={() => {
            setHideAsk(null)
            toggleVisibility(hideAsk.category, false)
          }}
        />
      )}

      {removing && (
        <DeleteCategoryDialog
          key={removing.id}
          category={removing}
          onClose={() => setRemoving(null)}
        />
      )}

      {sheet && (
        <CategoryFormSheet
          key={sheet.key}
          mode={sheet.mode}
          category={sheet.category}
          tree={data ?? []}
          onClose={() => setSheet(null)}
          onSaved={(id) => {
            setSheet(null)
            setFlashId(id)
          }}
        />
      )}
    </>
  )
}
