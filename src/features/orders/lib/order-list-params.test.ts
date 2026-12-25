import { describe, expect, it } from "vitest"

import {
  changeOrderFilters,
  DEFAULT_ORDER_PARAMS,
  hasActiveOrderFilters,
  isDateRangeInvalid,
  parseDay,
  parseOrderListParams,
  readOrderListState,
  toOrderApiQuery,
  toOrderSearchParams,
} from "./order-list-params"
import type { OrderListParams } from "./types"

const params = (p: Partial<OrderListParams> = {}): OrderListParams => ({
  ...DEFAULT_ORDER_PARAMS,
  ...p,
})
const parse = (search: string, state: unknown = null) =>
  parseOrderListParams(new URLSearchParams(search), state)

describe("parseDay", () => {
  it.each([
    ["2026-12-25", "2026-12-25"],
    ["2028-02-29", "2028-02-29"],
    ["2026-02-29", null],
    ["2026-02-30", null],
    ["2026-13-01", null],
    ["26/12/2026", null],
    ["0002-12-25", null],
    ["", null],
    [null, null],
  ])("%j → %j", (raw, expected) => {
    expect(parseDay(raw)).toBe(expected)
  })
})

describe("parseOrderListParams", () => {
  it("trống → mặc định; đủ → đọc hết", () => {
    expect(parse("")).toEqual(DEFAULT_ORDER_PARAMS)
    expect(
      parse("view=refund&from=2026-12-01&to=2026-12-25&page=2", { q: " a  b " })
    ).toEqual({
      q: "a b",
      view: "refund",
      from: "2026-12-01",
      to: "2026-12-25",
      page: 2,
    })
  })

  it.each([
    "view=xyz",
    "page=0",
    "page=-1",
    "page=abc",
    "page=100001",
    "from=2026-02-30",
    "to=abc",
    "q=0901234567",
  ])("%s → bỏ qua", (search) => {
    expect(parse(search)).toEqual(DEFAULT_ORDER_PARAMS)
  })

  it.each([[undefined], ["q"], [{ q: 5 }], [{}]])("state %j → q rỗng", (s) => {
    expect(parse("", s).q).toBe("")
  })
})

describe("toOrderSearchParams", () => {
  it("bỏ mặc định và không bao giờ có từ khoá", () => {
    expect(toOrderSearchParams(params({ q: "0901234567" })).toString()).toBe("")
  })

  it("đi một vòng không đổi", () => {
    const p = params({ view: "shipping", from: "2026-12-01", page: 9 })
    expect(parse(toOrderSearchParams(p).toString())).toEqual(p)
  })
})

describe("toOrderApiQuery", () => {
  it("mặc định và từ khoá trắng → chỉ page, size", () => {
    expect(toOrderApiQuery(params({ q: "  " }))).toEqual({ page: 1, size: 20 })
  })

  it("cần hoàn tiền → hai điều kiện; ngày gửi nguyên", () => {
    expect(
      toOrderApiQuery(
        params({
          q: "an",
          view: "refund",
          from: "2026-12-01",
          to: "2026-12-02",
        })
      )
    ).toEqual({
      page: 1,
      size: 20,
      q: "an",
      status: "CANCELLED",
      paymentStatus: "SUCCEEDED",
      from: "2026-12-01",
      to: "2026-12-02",
    })
    expect(toOrderApiQuery(params({ view: "cancelled" }))).toEqual({
      page: 1,
      size: 20,
      status: "CANCELLED",
    })
  })
})

describe("changeOrderFilters, hasActiveOrderFilters", () => {
  const at3 = params({ q: "an", page: 3 })

  it.each([
    { q: "binh" },
    { view: "pending" as const },
    { from: "2026-12-01" },
    { to: "2026-12-01" },
  ])("%j → về trang 1", (change) => {
    expect(changeOrderFilters(at3, change)).toEqual({
      ...at3,
      ...change,
      page: 1,
    })
    expect(hasActiveOrderFilters(params(change))).toBe(true)
  })

  it("không đổi gì → giữ nguyên; trang không tính là lọc", () => {
    expect(changeOrderFilters(at3, { q: "an" })).toBe(at3)
    expect(hasActiveOrderFilters(params({ page: 5 }))).toBe(false)
  })
})

describe("isDateRangeInvalid", () => {
  it.each([
    ["2026-12-01", "2026-12-02", false],
    ["2026-12-02", "2026-12-02", false],
    ["2026-12-03", "2026-12-02", true],
    [null, "2026-12-02", false],
    ["2026-12-03", null, false],
    [null, null, false],
  ])("%j đến %j → %s", (from, to, expected) => {
    expect(isDateRangeInvalid({ from, to })).toBe(expected)
  })
})

describe("readOrderListState", () => {
  it("giữ phần hợp lệ", () => {
    expect(
      readOrderListState({ listSearch: "view=pending&la=1&page=2", q: "an" })
    ).toEqual({ listSearch: "view=pending&page=2", q: "an" })
  })

  it.each([[null], [undefined], ["x"], [{ listSearch: 5 }]])(
    "%j → rỗng",
    (state) => {
      expect(readOrderListState(state)).toEqual({ listSearch: "", q: "" })
    }
  )
})
