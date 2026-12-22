import * as React from "react"

import { cn } from "@/lib/utils"

/*
 * Ô nhập theo DESIGN.md 2.3: cao 36px, bo 8px, viền border-input (3.42:1).
 * Focus: viền brand-600 + vòng 2px brand-600/25%. Lỗi (aria-invalid): viền danger-strong.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-border-input bg-canvas px-3 text-body text-ink transition-colors outline-none placeholder:text-ink-3 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-50 aria-invalid:border-danger-strong aria-invalid:focus-visible:ring-danger-strong/25",
        className
      )}
      {...props}
    />
  )
}

export { Input }
