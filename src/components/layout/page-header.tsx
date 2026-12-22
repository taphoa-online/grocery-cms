import type { ReactNode } from "react"

import { t } from "@/locales"

/**
 * Đầu trang theo DESIGN.md 2.2: tiêu đề căn trái (h1 duy nhất của trang), dòng mô tả bên dưới,
 * hành động chính đặt phải cùng hàng. Đặt luôn tiêu đề tab trình duyệt.
 */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <title>{`${title} · ${t.app.name}`}</title>
      <div className="min-w-0">
        <h1 className="text-page-title text-ink">{title}</h1>
        {description && (
          <p className="mt-1 text-body text-ink-2">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </header>
  )
}
