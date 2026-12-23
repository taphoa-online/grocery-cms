export type PaginationItem = number | "gap-start" | "gap-end"

/**
 * Các ô của thanh phân trang, tối đa 7 ô: trang đầu, trang cuối, trang hiện tại và hai trang cạnh nó; phần bỏ
 * qua thay bằng dấu ba chấm. `page` ngoài phạm vi thì coi như trang gần nhất.
 */
export function paginationItems(
  page: number,
  totalPages: number
): PaginationItem[] {
  const range = (from: number, to: number) =>
    Array.from({ length: Math.max(to - from + 1, 0) }, (_, i) => from + i)
  if (totalPages <= 7) return range(1, totalPages)
  const current = Math.min(Math.max(page, 1), totalPages)
  if (current <= 4) return [...range(1, 5), "gap-end", totalPages]
  if (current >= totalPages - 3)
    return [1, "gap-start", ...range(totalPages - 4, totalPages)]
  return [
    1,
    "gap-start",
    ...range(current - 1, current + 1),
    "gap-end",
    totalPages,
  ]
}
