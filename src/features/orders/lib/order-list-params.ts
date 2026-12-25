import { normalizeQuery, PAGE_SIZE, parsePage } from "@/lib/list-params"

import type {
  OrderListParams,
  OrderListQuery,
  OrderStatus,
  OrderView,
  PaymentStatus,
} from "./types"

export const DEFAULT_ORDER_PARAMS: OrderListParams = {
  q: "",
  view: "all",
  from: null,
  to: null,
  page: 1,
}

const VIEW_FILTERS: Record<
  OrderView,
  { status?: OrderStatus; paymentStatus?: PaymentStatus }
> = {
  all: {},
  pending: { status: "PENDING" },
  confirmed: { status: "CONFIRMED" },
  shipping: { status: "SHIPPING" },
  completed: { status: "COMPLETED" },
  cancelled: { status: "CANCELLED" },
  refund: { status: "CANCELLED", paymentStatus: "SUCCEEDED" },
}

export const ORDER_VIEWS = Object.keys(VIEW_FILTERS) as OrderView[]

/** Ngày có thật dạng `YYYY-MM-DD`, từ năm 1970. Đang gõ dở năm ("0002-12-25") → `null`. */
export function parseDay(raw: string | null | undefined): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw ?? "")
  if (!match) return null
  const [year, month, day] = match.slice(1).map(Number)
  if (year < 1970) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? match[0]
    : null
}

/** Đường dẫn + `state` của trang → bộ lọc. Cả hai đều đọc như dữ liệu lạ: giá trị sai thì dùng mặc định. */
export function parseOrderListParams(
  search: URLSearchParams,
  state: unknown
): OrderListParams {
  const q = (state as { q?: unknown } | null | undefined)?.q
  return {
    q: normalizeQuery(typeof q === "string" ? q : null),
    view: ORDER_VIEWS.find((v) => v === search.get("view")) ?? "all",
    from: parseDay(search.get("from")),
    to: parseDay(search.get("to")),
    page: parsePage(search.get("page")),
  }
}

/** Bộ lọc → đường dẫn. Không có từ khoá: nó có thể là số điện thoại khách, đi qua `state` của trang. */
export function toOrderSearchParams(params: OrderListParams): URLSearchParams {
  const search = new URLSearchParams()
  if (params.view !== "all") search.set("view", params.view)
  if (params.from) search.set("from", params.from)
  if (params.to) search.set("to", params.to)
  if (params.page > 1) search.set("page", String(params.page))
  return search
}

export function toOrderApiQuery(params: OrderListParams): OrderListQuery {
  const q = normalizeQuery(params.q)
  return {
    page: params.page,
    size: PAGE_SIZE,
    ...VIEW_FILTERS[params.view],
    ...(q && { q }),
    ...(params.from && { from: params.from }),
    ...(params.to && { to: params.to }),
  }
}

/** Đổi từ khoá / bộ lọc → về trang 1. Không có gì đổi thì trả lại đúng `params` cũ. */
export function changeOrderFilters(
  params: OrderListParams,
  change: Partial<Omit<OrderListParams, "page">>
): OrderListParams {
  const next = { ...params, ...change }
  const same =
    next.q === params.q &&
    next.view === params.view &&
    next.from === params.from &&
    next.to === params.to
  return same ? params : { ...next, page: 1 }
}

/** Có đang lọc / tìm không (trang không tính). */
export function hasActiveOrderFilters(params: OrderListParams): boolean {
  return (
    params.q !== "" ||
    params.view !== "all" ||
    params.from !== null ||
    params.to !== null
  )
}

/** "Từ ngày" sau "Đến ngày": máy chủ trả rỗng, màn hình phải nói rõ vì sao. */
export function isDateRangeInvalid({
  from,
  to,
}: Pick<OrderListParams, "from" | "to">): boolean {
  return from !== null && to !== null && from > to
}

/** Trạng thái danh sách mà link sang chi tiết mang theo, để quay lại đúng chỗ. */
export type OrderListState = { listSearch: string; q: string }

export function readOrderListState(state: unknown): OrderListState {
  const raw = (state as { listSearch?: unknown } | null | undefined)?.listSearch
  const params = parseOrderListParams(
    new URLSearchParams(typeof raw === "string" ? raw : ""),
    state
  )
  return { listSearch: toOrderSearchParams(params).toString(), q: params.q }
}
