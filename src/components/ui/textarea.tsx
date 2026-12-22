import * as React from "react"

import { cn } from "@/lib/utils"

/*
 * Ô nhiều dòng theo DESIGN.md 2.6: viền, focus và lỗi giống Input; cao 3 dòng, tự giãn tới 8 dòng
 * (field-sizing; trình duyệt chưa hỗ trợ thì giữ 3 dòng và cuộn).
 */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "block field-sizing-content max-h-[11.25rem] min-h-[4.75rem] w-full resize-none rounded-md border border-border-input bg-canvas px-3 py-2 text-body text-ink transition-colors outline-none placeholder:text-ink-3 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-50 aria-invalid:border-danger-strong aria-invalid:focus-visible:ring-danger-strong/25",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
