import {
  CircleCheckIcon,
  InfoIcon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

import { t } from "@/locales"

/** Mặc định 6 giây (DESIGN.md 2.7); toast lỗi tự đặt `duration: Infinity` trong notify. */
export const TOAST_DURATION_MS = 6_000

/*
 * Vùng toast theo DESIGN.md 2.7: góc dưới phải, nền canvas, bo 12px, bóng popover; màu theo trạng thái.
 * Không có giao diện tối nên không dùng next-themes.
 */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      duration={TOAST_DURATION_MS}
      containerAriaLabel={t.common.notifications}
      icons={{
        success: <CircleCheckIcon className="size-4 text-success-strong" />,
        info: <InfoIcon className="size-4 text-info-strong" />,
        warning: <TriangleAlertIcon className="size-4 text-warning-strong" />,
        error: <OctagonXIcon className="size-4 text-danger-strong" />,
      }}
      toastOptions={{
        closeButtonAriaLabel: t.common.close,
        // Vẫn bấm được "Thử lại" khi sheet/dialog (modal) đang đặt pointer-events: none lên body.
        style: { pointerEvents: "auto" },
        classNames: {
          toast:
            "flex w-[360px] items-start gap-3 rounded-lg bg-canvas p-4 text-body text-ink shadow-popover",
          title: "text-body-strong text-ink",
          description: "text-body text-ink-2",
          actionButton:
            "rounded-pill border border-border-input bg-canvas px-3 text-body-strong text-ink",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
