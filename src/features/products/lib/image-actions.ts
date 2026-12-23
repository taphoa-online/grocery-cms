import { moveItem } from "@/lib/move-item"

import type { ProductImage } from "./types"

/** Thứ tự id mới khi chuyển ảnh từ `from` tới `to`; cùng chỗ hoặc ngoài phạm vi → `null` (không gửi). */
export function planImageOrder(
  images: ReadonlyArray<Pick<ProductImage, "id">>,
  from: number,
  to: number
): number[] | null {
  return from === to
    ? null
    : moveItem(
        images.map((i) => i.id),
        from,
        to
      )
}

/** Xếp ảnh theo thứ tự id. Bộ id không khớp (ảnh vừa thêm / gỡ) → giữ nguyên, không làm mất ảnh. */
export function applyImageOrder(
  images: ProductImage[],
  orderedIds: readonly number[]
): ProductImage[] {
  const byId = new Map(images.map((i) => [i.id, i]))
  const ordered = orderedIds.flatMap((id, sortOrder) => {
    const image = byId.get(id)
    byId.delete(id)
    return image ? [{ ...image, sortOrder }] : []
  })
  return ordered.length === images.length &&
    ordered.length === orderedIds.length
    ? ordered
    : images
}

export type ImageActionState =
  { enabled: true } | { enabled: false; reason: "first" | "last" | "busy" }

/** Mục nào trong menu của một ảnh dùng được, kèm lý do khoá. */
export function imageActions(
  index: number,
  count: number,
  busy: { reorder: boolean; remove: boolean }
): Record<
  "makeCover" | "moveForward" | "moveBack" | "remove",
  ImageActionState
> {
  const state = (
    isBusy: boolean,
    blocked?: "first" | "last" | false
  ): ImageActionState =>
    blocked
      ? { enabled: false, reason: blocked }
      : isBusy
        ? { enabled: false, reason: "busy" }
        : { enabled: true }
  const first = index === 0 && "first"
  return {
    makeCover: state(busy.reorder, first),
    moveForward: state(busy.reorder, first),
    moveBack: state(busy.reorder, index === count - 1 && "last"),
    remove: state(busy.remove),
  }
}
