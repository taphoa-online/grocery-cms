import { useEffect, useRef } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { useAuthSession } from "@/features/auth/session/use-auth"

import { PENDING_POLL_MS, shouldPoll } from "../lib/pending-poll"
import { orderApi } from "./order-api"
import { orderKeys } from "./order-keys"

/**
 * Số đơn chờ xác nhận, tự tải lại mỗi phút khi có người đang dùng (DESIGN.md 2.13). Không dùng `refetchInterval`: gọi đều
 * đặn sẽ gặp 401 rồi tự gia hạn, phiên không bao giờ hết; mà trả `false` thì nó dừng hẳn, không chạy lại khi người dùng
 * quay lại.
 */
export function usePendingOrderCount(): number | undefined {
  const session = useAuthSession()
  const queryClient = useQueryClient()
  const { data: count, refetch } = useQuery({
    queryKey: orderKeys.pendingCount(),
    queryFn: ({ signal }) => orderApi.fetchPendingCount(signal),
  })

  useEffect(() => {
    let stopWaiting: (() => void) | null = null
    const tick = () => {
      const visible = document.visibilityState === "visible"
      const lastInteractionAt = session.lastInteractionAt()
      if (shouldPoll({ now: Date.now(), lastInteractionAt, visible })) {
        void refetch()
        return
      }
      stopWaiting ??= session.onNextInteraction(() => {
        stopWaiting = null
        void refetch()
      })
    }
    const timer = setInterval(tick, PENDING_POLL_MS)
    return () => {
      clearInterval(timer)
      stopWaiting?.()
    }
  }, [session, refetch])

  // Số đổi nghĩa là có đơn mới hoặc đơn vừa được xử lý: danh sách đang mở cũng đã cũ.
  const previous = useRef(count)
  useEffect(() => {
    if (previous.current !== undefined && previous.current !== count)
      void queryClient.invalidateQueries({ queryKey: orderKeys.lists() })
    previous.current = count
  }, [count, queryClient])

  return count
}
