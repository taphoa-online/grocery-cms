/** Thao tác trên toast (vd. "Thử lại") không tính là bấm ra ngoài hộp thoại hay khung trượt. */
export function isInsideToaster(target: EventTarget | null) {
  return target instanceof Element && !!target.closest("[data-sonner-toaster]")
}
