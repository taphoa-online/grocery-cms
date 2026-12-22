import type { ReactNode } from "react"

/** Khối trạng thái rỗng (DESIGN.md 2.9): tiêu đề, một câu gợi ý việc làm tiếp, một hành động chính. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <section className="flex flex-col items-center rounded-lg border border-hairline px-6 py-12 text-center">
      <h2 className="text-section-title text-ink">{title}</h2>
      {description && (
        <p className="mt-2 max-w-md text-body text-ink-2">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </section>
  )
}
