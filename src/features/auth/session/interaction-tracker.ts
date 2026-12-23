/** Chỉ tính gõ phím và bấm / chạm; di chuột, lăn chuột, cuộn không tính (Q2). */
const INTERACTION_EVENTS = ["keydown", "pointerdown"] as const

/**
 * Ghi lần tương tác gần nhất trong tab để quyết định gia hạn chủ động (research R5). Nghe ở pha capture,
 * passive — không chặn hay làm chậm thao tác.
 */
export function createInteractionTracker(
  target: EventTarget,
  clock: () => number
) {
  let last: number | null = null
  let listening = false
  const waiting = new Set<() => void>()
  const onInteraction = () => {
    last = clock()
    const listeners = [...waiting]
    waiting.clear()
    listeners.forEach((listener) => listener())
  }
  const options: AddEventListenerOptions = { capture: true, passive: true }

  return {
    start() {
      if (listening) return
      listening = true
      for (const type of INTERACTION_EVENTS)
        target.addEventListener(type, onInteraction, options)
    },
    stop() {
      if (!listening) return
      listening = false
      for (const type of INTERACTION_EVENTS)
        target.removeEventListener(type, onInteraction, options)
    },
    lastInteractionAt: (): number | null => last,
    /** Gọi `listener` đúng một lần ở lần tương tác kế tiếp. Trả hàm huỷ. */
    onNextInteraction(listener: () => void): () => void {
      waiting.add(listener)
      return () => {
        waiting.delete(listener)
      }
    },
    /** Ghi tương tác ngay (vd. vừa đăng nhập xong). */
    markInteraction: onInteraction,
  }
}

export type InteractionTracker = ReturnType<typeof createInteractionTracker>
