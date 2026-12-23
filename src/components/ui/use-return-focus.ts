import { useRef } from "react"

/**
 * Phần tử nhận lại focus khi hộp đóng: phần tử đang focus lúc mở. Mở từ một mục menu thì mục đó sắp biến mất, nên
 * lấy nút đã mở menu (Radix gắn id của nút vào `aria-labelledby` của menu).
 */
export function returnFocusTarget(active: Element | null): HTMLElement | null {
  const triggerId = active
    ?.closest('[role="menu"]')
    ?.getAttribute("aria-labelledby")
  const target = triggerId ? document.getElementById(triggerId) : active
  return target instanceof HTMLElement ? target : null
}

type AutoFocusHandler = (event: Event) => void

/**
 * Trả focus về nơi mở khi đóng hộp. Radix chỉ trả về `Trigger`; hộp mở bằng state không có `Trigger` nên focus rơi
 * về `body` và người dùng bàn phím mất chỗ. Nơi gọi tự đặt focus thì gọi `event.preventDefault()` như thường.
 */
export function useReturnFocus({
  onOpenAutoFocus,
  onCloseAutoFocus,
}: {
  onOpenAutoFocus?: AutoFocusHandler
  onCloseAutoFocus?: AutoFocusHandler
}) {
  const target = useRef<HTMLElement | null>(null)
  return {
    onOpenAutoFocus: (event: Event) => {
      target.current = returnFocusTarget(document.activeElement)
      onOpenAutoFocus?.(event)
    },
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event)
      if (event.defaultPrevented || !target.current?.isConnected) return
      event.preventDefault()
      target.current.focus()
    },
  }
}
