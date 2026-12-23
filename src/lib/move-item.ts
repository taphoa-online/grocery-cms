/**
 * Thứ tự mới sau khi chuyển phần tử ở `from` tới `to` (dùng chung cho kéo thả, bàn phím, "Chuyển lên/xuống").
 * Chỉ số ngoài phạm vi → `null`. Không sửa mảng đầu vào.
 */
export function moveItem(
  ids: readonly number[],
  from: number,
  to: number
): number[] | null {
  const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < ids.length
  if (!inRange(from) || !inRange(to)) return null
  const next = [...ids]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}
