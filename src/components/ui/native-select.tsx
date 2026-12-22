import * as React from "react"
import { ChevronDownIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/*
 * Ô chọn dùng <select> của trình duyệt (DESIGN.md 2.6): lựa chọn bị khoá (`disabled`) vẫn được trình đọc
 * màn hình đọc kèm lý do trong nhãn, chạy tốt trên cảm ứng. Viền, focus, lỗi giống Input.
 */
function NativeSelect({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="native-select"
        className={cn(
          "h-9 w-full appearance-none rounded-md border border-border-input bg-canvas pr-9 pl-3 text-body text-ink transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-50 aria-invalid:border-danger-strong",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-2"
      />
    </div>
  )
}

export { NativeSelect }
