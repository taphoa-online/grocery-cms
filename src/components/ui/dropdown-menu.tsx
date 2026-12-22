import * as React from "react"
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

/*
 * Menu theo DESIGN.md 2.4: lớp nổi bo 8px, bóng popover; mục cao 32px. Mục bị khoá vẫn hiện, lý do nằm
 * ngay dưới nhãn (không chỉ tooltip — thiết bị cảm ứng không có hover) và gắn bằng aria-describedby.
 */
const DropdownMenu = DropdownMenuPrimitive.Root
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger
const DropdownMenuGroup = DropdownMenuPrimitive.Group

function DropdownMenuContent({
  className,
  align = "end",
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-56 overflow-y-auto rounded-md bg-canvas p-1 text-ink shadow-popover data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none",
          className
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  )
}

function DropdownMenuItem({
  className,
  children,
  tone = "default",
  reason,
  disabled,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  tone?: "default" | "danger"
  /** Lý do mục bị khoá; chỉ hiện khi `disabled`. */
  reason?: string
}) {
  const labelId = React.useId()
  const reasonId = React.useId()
  const showReason = Boolean(disabled && reason)

  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-tone={tone}
      disabled={disabled}
      // Tên chỉ lấy từ nhãn; lý do là mô tả, không gộp vào tên.
      aria-labelledby={showReason ? labelId : undefined}
      aria-describedby={showReason ? reasonId : undefined}
      className={cn(
        "flex min-h-8 cursor-default flex-col justify-center rounded-sm px-2 py-1.5 text-body outline-none select-none focus:bg-surface-2 data-[disabled]:cursor-not-allowed data-[tone=danger]:text-danger-fg [&_svg]:size-4 [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      <span
        id={labelId}
        className={cn("flex items-center gap-2", disabled && "opacity-50")}
      >
        {children}
      </span>
      {showReason && (
        <span id={reasonId} className="text-caption text-ink-2">
          {reason}
        </span>
      )}
    </DropdownMenuPrimitive.Item>
  )
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-hairline", className)}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
}
