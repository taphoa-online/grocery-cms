import { Loader2Icon } from "lucide-react"

import { t } from "@/locales"

/** Màn hình chờ khi khôi phục đăng nhập (DESIGN.md 2.11): tên app + spinner 16px, không khung trang. */
export function AppLoadingScreen() {
  return (
    <div
      role="status"
      aria-label={t.auth.restoring}
      className="flex min-h-svh items-center justify-center gap-2 bg-canvas"
    >
      <span className="text-section-title text-ink-2">{t.app.name}</span>
      <Loader2Icon
        aria-hidden
        className="size-4 animate-spin text-ink-2 motion-reduce:animate-none"
      />
    </div>
  )
}
