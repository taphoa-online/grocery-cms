import { normalizeText } from "@/lib/text"

import { PAGE_MAX, PAGE_SIZE, QUERY_MAX } from "./limits"
import type { ListParams, ProductListQuery, StatusFilter } from "./types"

export const DEFAULT_LIST_PARAMS: ListParams = {
  q: "",
  categoryId: null,
  status: "all",
  page: 1,
}

const STATUSES: readonly StatusFilter[] = ["all", "visible", "hidden"]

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

/** Đường dẫn → tham số. Giá trị sai thì dùng mặc định, không báo lỗi. */
export function parseListParams(search: URLSearchParams): ListParams {
  const page = parsePositiveInt(search.get("page"))
  return {
    q: normalizeQuery(search.get("q")),
    categoryId: parsePositiveInt(search.get("category")),
    status: STATUSES.find((s) => s === search.get("status")) ?? "all",
    page: page !== null && page <= PAGE_MAX ? page : 1,
  }
}

/** Tham số → đường dẫn; giá trị mặc định không ghi ra. */
export function toSearchParams(params: ListParams): URLSearchParams {
  const search = new URLSearchParams()
  if (params.q) search.set("q", params.q)
  if (params.categoryId !== null)
    search.set("category", String(params.categoryId))
  if (params.status !== "all") search.set("status", params.status)
  if (params.page > 1) search.set("page", String(params.page))
  return search
}

/** Đổi từ khoá / bộ lọc → về trang 1. Không có gì đổi thì giữ nguyên (kể cả trang). */
export function changeFilters(
  params: ListParams,
  change: Partial<Omit<ListParams, "page">>
): ListParams {
  const next = { ...params, ...change }
  const same =
    next.q === params.q &&
    next.categoryId === params.categoryId &&
    next.status === params.status
  return same ? params : { ...next, page: 1 }
}

export function toApiQuery(params: ListParams): ProductListQuery {
  const q = normalizeQuery(params.q)
  return {
    page: params.page,
    size: PAGE_SIZE,
    ...(q && { q }),
    ...(params.categoryId !== null && { categoryId: params.categoryId }),
    ...(params.status !== "all" && { visible: params.status === "visible" }),
  }
}

/** Có đang lọc / tìm không (trang không tính). */
export function hasActiveFilters(params: ListParams): boolean {
  return (
    params.q !== "" || params.categoryId !== null || params.status !== "all"
  )
}

/** Trang nằm trong phạm vi còn dữ liệu; danh sách rỗng → 1. */
export function clampPage(page: number, totalPages: number): number {
  return Math.min(Math.max(page, 1), Math.max(totalPages, 1))
}

/**
 * Bộ lọc của danh sách mà link sang trang tạo / sửa mang theo (`state.listSearch`), để "Quay lại danh sách" về đúng
 * chỗ. `state` nằm trong lịch sử trình duyệt nên đọc như dữ liệu lạ: chỉ giữ tham số hợp lệ.
 */
export function readListSearch(state: unknown): string {
  if (typeof state !== "object" || state === null) return ""
  const { listSearch } = state as { listSearch?: unknown }
  if (typeof listSearch !== "string") return ""
  return toSearchParams(
    parseListParams(new URLSearchParams(listSearch))
  ).toString()
}
