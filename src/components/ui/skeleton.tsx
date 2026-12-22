import * as React from "react"

import { cn } from "@/lib/utils"

/* Khối giữ chỗ theo DESIGN.md 2.9: nền surface-2, bo 6px; tắt nhấp nháy khi giảm chuyển động. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        "animate-pulse rounded-sm bg-surface-2 motion-reduce:animate-none",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
