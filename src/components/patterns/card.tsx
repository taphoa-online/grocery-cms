import { useId, type ReactNode } from "react"

import { cn } from "@/lib/utils"

/** Khối nội dung có tiêu đề (DESIGN.md 2.12): khung trắng, viền hairline, không bóng. */
export function Card({
  title,
  description,
  actions,
  className,
  children,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "rounded-lg border border-hairline bg-canvas p-6 max-md:p-4",
        className
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="text-section-title text-ink">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-caption text-ink-2">{description}</p>
          )}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
