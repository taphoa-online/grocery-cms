import { useEffect, useEffectEvent, useId, useState } from "react"
import { SearchIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { t } from "@/locales"

import { QUERY_MAX } from "../lib/limits"
import type { CategoryOption } from "../lib/product-display"
import { hasActiveFilters, normalizeQuery } from "../lib/product-list-params"
import type { ListParams, StatusFilter } from "../lib/types"

export const SEARCH_DELAY_MS = 300

/**
 * Ô tìm: giữ chữ đang gõ riêng, báo ra ngoài sau 300ms ngừng gõ hoặc khi bấm Enter. Từ khoá trên đường dẫn đổi
 * từ nơi khác (nút quay lại, link) thì ô theo; đổi do chính ô này gửi thì giữ nguyên chữ đang gõ tiếp.
 */
function SearchBox({
  value,
  onSearch,
}: {
  value: string
  onSearch: (q: string) => void
}) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  const [sent, setSent] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value !== sent) {
      setText(value)
      setSent(value)
    }
  }

  const send = () => {
    const q = normalizeQuery(text)
    if (q === sent) return
    setSent(q)
    onSearch(q)
  }
  const sendLatest = useEffectEvent(send)
  useEffect(() => {
    const timer = setTimeout(() => sendLatest(), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <form
      role="search"
      className="relative min-w-0 md:w-80"
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
    >
      <SearchIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2"
      />
      <Input
        type="search"
        aria-label={t.products.filters.search}
        placeholder={t.products.filters.search}
        maxLength={QUERY_MAX}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="pl-9"
      />
    </form>
  )
}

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
