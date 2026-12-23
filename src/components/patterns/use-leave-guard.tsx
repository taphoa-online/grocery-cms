import { useCallback, useEffect, useRef, type ReactNode } from "react"
import { useBlocker, type BlockerFunction } from "react-router"

import { DiscardDialog } from "@/components/patterns/discard-dialog"

/**
 * Hỏi trước khi rời trang còn việc dở (research R9): chuyển trang trong app thì hiện hộp hỏi, tải lại hoặc đóng
 * tab thì dùng hộp của trình duyệt. react-router chỉ nhận một blocker nên mỗi trang gọi hook này một lần.
 *
 * - `dialog`: đặt vào JSX của trang.
 * - `release()`: gọi ngay trước khi trang tự chuyển đi (vd. tạo xong) để không bị hỏi.
 */
export function useLeaveGuard(
  active: boolean,
  description?: string
): { dialog: ReactNode; release: () => void } {
  const released = useRef(false)
  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      active &&
      !released.current &&
      currentLocation.pathname !== nextLocation.pathname,
    [active]
  )
  const blocker = useBlocker(shouldBlock)

  useEffect(() => {
    if (!active) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!released.current) event.preventDefault()
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [active])

  const release = useCallback(() => {
    released.current = true
  }, [])

  return {
    release,
    dialog: (
      <DiscardDialog
        open={blocker.state === "blocked"}
        description={description}
        onKeep={() => blocker.reset?.()}
        onDiscard={() => blocker.proceed?.()}
      />
    ),
  }
}
