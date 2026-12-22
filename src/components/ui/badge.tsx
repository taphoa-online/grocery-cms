import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

/*
 * Badge trạng thái theo DESIGN.md 2.3: pill, cao 22px, chấm tròn 6px + chữ 13px.
 * Trạng thái luôn đi kèm chữ, không chỉ dựa vào màu (chấm tròn chỉ để trang trí).
 */
const badgeVariants = cva(
  "inline-flex h-[22px] w-fit shrink-0 items-center gap-1.5 rounded-pill px-2.5 text-caption whitespace-nowrap before:size-1.5 before:shrink-0 before:rounded-full before:content-['']",
  {
    variants: {
      tone: {
        success: "bg-success-bg text-success-fg before:bg-success-strong",
        warning: "bg-warning-bg text-warning-fg before:bg-warning-strong",
        danger: "bg-danger-bg text-danger-fg before:bg-danger-strong",
        info: "bg-info-bg text-info-fg before:bg-info-strong",
        neutral: "bg-neutral-bg text-neutral-fg before:bg-neutral-strong",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  }
)

function Badge({
  className,
  tone = "neutral",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-tone={tone}
      className={cn(badgeVariants({ tone }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
