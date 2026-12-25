import { normalizeText } from "@/lib/text"

/*
 * Phần chung của các trang danh sách: đọc tham số trên đường dẫn và tính trang. Giới hạn theo backend
 * (PageResponse.java): trang tối đa 100.000, từ khoá tối đa 100 ký tự.
 */
export const PAGE_SIZE = 20
export const PAGE_MAX = 100_000
export const QUERY_MAX = 100

/** Số nguyên dương viết thường ("12"); "0", "-1", "1.5", "1e3", "abc" → `null`. */
export function parsePositiveInt(
  raw: string | null | undefined
): number | null {
  if (!raw || !/^[1-9]\d*$/.test(raw)) return null
  const value = Number(raw)
  return Number.isSafeInteger(value) ? value : null
}

/** Từ khoá như backend nhận: gộp khoảng trắng, tối đa 100 ký tự. */
export function normalizeQuery(raw: string | null | undefined): string {
  return normalizeText(raw).slice(0, QUERY_MAX).trim()
}

/** Số trang trên đường dẫn; sai hoặc quá lớn → 1. */
export function parsePage(raw: string | null | undefined): number {
  const page = parsePositiveInt(raw)
  return page !== null && page <= PAGE_MAX ? page : 1
}

/** Trang nằm trong phạm vi còn dữ liệu; danh sách rỗng → 1. */
export function clampPage(page: number, totalPages: number): number {
  return Math.min(Math.max(page, 1), Math.max(totalPages, 1))
}

/** "1–20 trong 57": vị trí dòng đầu, dòng cuối của trang. */
export function pageRange(
  page: number,
  size: number,
  itemCount: number
): { from: number; to: number } {
  if (itemCount <= 0) return { from: 0, to: 0 }
  const from = (page - 1) * size + 1
  return { from, to: from + itemCount - 1 }
}
