import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
import { t } from "@/locales"

/** Bộ đếm "12/100" góc phải dưới ô (DESIGN.md 2.3). `count` là độ dài sau chuẩn hoá, nơi gọi tự tính. */
export function CharCounter({
  id,
  count,
  max,
}: {
  id: string
  count: number
  max: number
}) {
  return (
    <span
      id={id}
      aria-label={t.common.counterLabel(count, max)}
      className={cn(
        "ml-auto text-caption tabular-nums",
        count > max ? "text-danger-fg" : "text-ink-2"
      )}
    >
      {t.common.counter(count, max)}
    </span>
  )
}

/** Hàng dưới ô: câu lỗi / gợi ý bên trái, bộ đếm bên phải. */
export function FieldFooter({ children }: { children: ReactNode }) {
  return <div className="flex items-start gap-3">{children}</div>
}
