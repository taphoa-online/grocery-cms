import { useId } from "react"

import { SearchBox } from "@/components/patterns/search-box"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { t } from "@/locales"

import type { CategoryOption } from "../lib/product-display"
import { hasActiveFilters } from "../lib/product-list-params"
import type { ListParams, StatusFilter } from "../lib/types"

/** Danh mục cho ô lọc: đang tải / lỗi thì khoá ô kèm lý do, danh sách sản phẩm vẫn dùng được. */
export type CategoryFilterState =
  | { status: "loading" }
  | { status: "error"; onRetry: () => void }
  | { status: "ready"; options: CategoryOption[] }

const optionLabel = ({ name, depth, hidden }: CategoryOption) =>
  t.products.categoryOption(name, depth, hidden)

export function ProductFilters({
  params,
  categories,
  onChange,
  onClear,
}: {
  params: ListParams
  categories: CategoryFilterState
  onChange: (
    change: Partial<Omit<ListParams, "page">>,
    options?: { replace: boolean }
  ) => void
  onClear: () => void
}) {
  const id = useId()
  const texts = t.products.filters
  const ready = categories.status === "ready"
  const missing =
    ready &&
    params.categoryId !== null &&
    !categories.options.some((o) => o.id === params.categoryId)
  const note =
    categories.status === "error"
      ? texts.categoriesFailed
      : missing
        ? texts.categoryMissing
        : null

  return (
    <div className="mb-4 flex flex-col gap-2">
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
        <SearchBox
          label={texts.search}
          value={params.q}
          onSearch={(q) => onChange({ q }, { replace: true })}
        />
        <div className="md:w-56">
          <NativeSelect
            aria-label={texts.category}
            aria-describedby={note ? `${id}-note` : undefined}
            disabled={!ready}
            value={params.categoryId ?? ""}
            onChange={(event) =>
              onChange({
                categoryId:
                  event.target.value === "" ? null : Number(event.target.value),
              })
            }
          >
            <option value="">
              {categories.status === "loading"
                ? t.common.loading
                : texts.allCategories}
            </option>
            {!ready && params.categoryId !== null && (
              <option value={params.categoryId}>{texts.categoryUnknown}</option>
            )}
            {missing && params.categoryId !== null && (
              <option value={params.categoryId}>{texts.categoryGone}</option>
            )}
            {ready &&
              categories.options.map((option) => (
                <option key={option.id} value={option.id}>
                  {optionLabel(option)}
                </option>
              ))}
          </NativeSelect>
        </div>
        <div className="md:w-56">
          <NativeSelect
            aria-label={texts.status}
            value={params.status}
            onChange={(event) =>
              onChange({ status: event.target.value as StatusFilter })
            }
          >
            {(["all", "visible", "hidden"] as const).map((status) => (
              <option key={status} value={status}>
                {texts.statuses[status]}
              </option>
            ))}
          </NativeSelect>
        </div>
        {hasActiveFilters(params) && (
          <Button variant="ghost" onClick={onClear}>
            {texts.clear}
          </Button>
        )}
      </div>
      {note && (
        <p id={`${id}-note`} className="text-caption text-ink-2">
          {note}
          {categories.status === "error" && (
            <Button
              variant="link"
              size="sm"
              onClick={categories.onRetry}
              className="text-caption"
            >
              {t.common.retry}
            </Button>
          )}
        </p>
      )}
    </div>
  )
}
