import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

/*
 * Nút theo DESIGN.md 2.3: nút có chữ luôn pill, cao 36px, đệm ngang 16px, chữ body-strong.
 * Nút chỉ có icon: vuông bo 8px, 32×32. Focus: viền 2px màu ring cách 2px.
 * Disabled không chặn con trỏ để còn hiện tooltip giải thích vì sao bị khoá.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-pill text-body-strong whitespace-nowrap transition-colors outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active disabled:hover:bg-primary",
        secondary:
          "border border-border-input bg-canvas text-ink hover:bg-surface-2 disabled:hover:bg-canvas",
        ghost:
          "text-ink-2 hover:bg-surface-2 hover:text-ink disabled:hover:bg-transparent",
        destructive:
          "bg-danger-strong text-primary-foreground hover:bg-danger-fg disabled:hover:bg-danger-strong",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        md: "h-9 px-4",
        sm: "h-8 px-3",
        // 32px với chuột, 44px trên cảm ứng (DESIGN.md 2.10).
        icon: "size-8 rounded-md pointer-coarse:size-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
)

function Button({
  className,
  variant = "primary",
  size = "md",
  asChild = false,
  type,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      // Mặc định "button" để nút trong form không vô tình gửi form; nút gửi phải ghi rõ type="submit".
      type={asChild ? type : (type ?? "button")}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
