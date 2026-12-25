import { useId, useState } from "react"

import { FieldMessage } from "@/components/patterns/field-message"
import { SearchBox } from "@/components/patterns/search-box"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { t } from "@/locales"

import {
  hasActiveOrderFilters,
  isDateRangeInvalid,
  ORDER_VIEWS,
  parseDay,
} from "../lib/order-list-params"
import type { OrderListParams, OrderView } from "../lib/types"

/**
 * Ô ngày giữ chữ đang gõ riêng: gõ năm "2026" đi qua "0002", "0020"… là ngày chưa dùng được, đưa ngay ra bộ lọc thì ô bị
 * xoá trắng giữa chừng. Bộ lọc đổi từ nơi khác thì ô theo.
 */
function DayInput({
  label,
  value,
  invalid,
  describedBy,
  onChange,
}: {
  label: string
  value: string | null
  invalid: boolean
  describedBy: string | undefined
  onChange: (day: string | null) => void
}) {
  const [text, setText] = useState(value ?? "")
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value !== parseDay(text)) setText(value ?? "")
  }
  return (
    <label className="flex items-center gap-2 text-caption text-ink-2">
      <span className="shrink-0 max-md:w-20">{label}</span>
      <Input
        type="date"
        className="md:w-40"
        value={text}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          const next = event.target.value
          setText(next)
          const day = parseDay(next)
          if (next === "" || day !== null) onChange(day)
        }}
      />
    </label>
  )
}

export function OrderFilters({
  params,
  onChange,
  onClear,
}: {
  params: OrderListParams
  onChange: (
    change: Partial<Omit<OrderListParams, "page">>,
    options?: { replace: boolean }
  ) => void
  onClear: () => void
}) {
  const id = useId()
  const texts = t.orders.filters
  const invalid = isDateRangeInvalid(params)
  const describedBy = invalid ? `${id}-range` : undefined

  return (
    <div className="mb-4 flex flex-col gap-2">
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
        <SearchBox
          label={texts.search}
          value={params.q}
          onSearch={(q) => onChange({ q }, { replace: true })}
        />
        <div className="md:w-44">
          <NativeSelect
            aria-label={texts.view}
            value={params.view}
            onChange={(event) =>
              onChange({ view: event.target.value as OrderView })
            }
          >
            {ORDER_VIEWS.map((view) => (
              <option key={view} value={view}>
                {texts.views[view]}
              </option>
            ))}
          </NativeSelect>
        </div>
        <DayInput
          label={texts.from}
          value={params.from}
          invalid={invalid}
          describedBy={describedBy}
          onChange={(from) => onChange({ from })}
        />
        <DayInput
          label={texts.to}
          value={params.to}
          invalid={invalid}
          describedBy={describedBy}
          onChange={(to) => onChange({ to })}
        />
        {hasActiveOrderFilters(params) && (
          <Button variant="ghost" onClick={onClear}>
            {texts.clear}
          </Button>
        )}
      </div>
      {invalid && <FieldMessage id={`${id}-range`} text={texts.invalidRange} />}
    </div>
  )
}
