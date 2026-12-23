import type { ReactNode } from "react"
import { cva } from "class-variance-authority"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
} from "lucide-react"

import { TraceId } from "@/components/patterns/trace-id"
import { cn } from "@/lib/utils"

export type BannerTone = "danger" | "warning" | "info" | "success"

const bannerVariants = cva("flex gap-3 rounded-md p-3 text-body", {
  variants: {
    tone: {
      danger: "bg-danger-bg text-danger-fg",
      warning: "bg-warning-bg text-warning-fg",
      info: "bg-info-bg text-info-fg",
      success: "bg-success-bg text-success-fg",
    },
  },
})

const ICONS = {
  danger: CircleAlertIcon,
  warning: TriangleAlertIcon,
  info: InfoIcon,
  success: CircleCheckIcon,
} as const

/**
 * Banner cấp form / cấp vùng (DESIGN.md 2.7): nền theo trạng thái, icon trái, nội dung, hành động phải.
 * danger dùng role="alert" (đọc ngay); warning/info/success dùng role="status".
 */
export function InlineBanner({
  tone,
  title,
  children,
  action,
  traceId = null,
  className,
}: {
  tone: BannerTone
  title: string
  children?: ReactNode
  action?: ReactNode
  traceId?: string | null
  className?: string
}) {
  const Icon = ICONS[tone]
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      data-tone={tone}
      className={cn(bannerVariants({ tone }), className)}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-body-strong">{title}</p>
        {children && <div className="mt-1">{children}</div>}
        <TraceId id={traceId} />
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  )
}
