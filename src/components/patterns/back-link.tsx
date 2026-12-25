import type { ReactNode } from "react"
import { ChevronLeftIcon } from "lucide-react"
import { Link, type To } from "react-router"

/** Link quay lại phía trên tiêu đề trang chi tiết. */
export function BackLink({
  to,
  state,
  children,
}: {
  to: To
  state?: unknown
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      state={state}
      className="mb-2 inline-flex min-h-8 items-center gap-1 rounded-sm text-body text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:min-h-11"
    >
      <ChevronLeftIcon aria-hidden className="size-4" />
      {children}
    </Link>
  )
}
