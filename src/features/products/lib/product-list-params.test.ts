import { describe, expect, it } from "vitest"

import {
  changeFilters,
  clampPage,
  DEFAULT_LIST_PARAMS,
  hasActiveFilters,
  normalizeQuery,
  parseListParams,
  parsePositiveInt,
  readListSearch,
  toApiQuery,
  toSearchParams,
} from "./product-list-params"
import type { ListParams } from "./types"

const params = (p: Partial<ListParams> = {}): ListParams => ({
  ...DEFAULT_LIST_PARAMS,
  ...p,
})
const parse = (search: string) => parseListParams(new URLSearchParams(search))

describe("parsePositiveInt", () => {
  it.each([
    ["1", 1],
    ["42", 42],
    ["0", null],
    ["-1", null],
    ["1.5", null],
    ["1e3", null],
    ["01", null],
    [" 1", null],
    ["abc", null],
    ["99999999999999999999", null],
    ["", null],
    [null, null],
    [undefined, null],
  ])("%j → %j", (raw, expected) => {
    expect(parsePositiveInt(raw)).toBe(expected)
  })
})

describe("normalizeQuery", () => {
  it("gộp khoảng trắng, cắt còn 100 ký tự", () => {
    expect(normalizeQuery("  nuoc   mam ")).toBe("nuoc mam")
    expect(normalizeQuery("a".repeat(101))).toHaveLength(100)
    expect(normalizeQuery(`${"a".repeat(99)} b`)).toBe("a".repeat(99))
    expect(normalizeQuery(null)).toBe("")
  })
})

describe("parseListParams", () => {
  it("trống → mặc định; đủ → đọc hết", () => {
    expect(parse("")).toEqual(DEFAULT_LIST_PARAMS)
    expect(parse("q=bia&category=7&status=hidden&page=2")).toEqual({
      q: "bia",
      categoryId: 7,
      status: "hidden",
      page: 2,
    })
  })

  it.each([
    "page=0",
    "page=-1",
    "page=abc",
    "page=100001",
    "status=xyz",
    "category=abc",
    "category=0",
    "q=%20%20",
    "la=1",
  ])("%s → bỏ qua giá trị sai", (search) => {
    expect(parse(search)).toEqual(DEFAULT_LIST_PARAMS)
  })

  it("page 100000 còn hợp lệ", () => {
    expect(parse("page=100000").page).toBe(100000)
  })
})

describe("toSearchParams", () => {
  it("mặc định → rỗng", () => {
    expect(toSearchParams(DEFAULT_LIST_PARAMS).toString()).toBe("")
  })

  it.each([
    params({ q: "nước mắm" }),
    params({ categoryId: 3, status: "visible", page: 9 }),
  ])("đi một vòng không đổi: %j", (p) => {
    expect(parse(toSearchParams(p).toString())).toEqual(p)
  })
})

describe("changeFilters", () => {
  const at3 = params({ q: "bia", page: 3 })

  it.each([{ q: "coca" }, { categoryId: 1 }, { status: "hidden" as const }])(
    "%j → về trang 1",
    (change) => {
      expect(changeFilters(at3, change)).toEqual({ ...at3, ...change, page: 1 })
    }
  )

  it("không đổi gì → giữ nguyên trang", () => {
    expect(changeFilters(at3, { q: "bia" })).toBe(at3)
  })
})

describe("toApiQuery", () => {
  it("bỏ bộ lọc trống, luôn có page và size", () => {
    expect(toApiQuery(params({ q: "  " }))).toEqual({ page: 1, size: 20 })
  })

  it("trạng thái → visible true/false", () => {
    expect(toApiQuery(params({ status: "visible" })).visible).toBe(true)
    expect(
      toApiQuery(params({ status: "hidden", categoryId: 7, q: "a", page: 2 }))
    ).toEqual({ page: 2, size: 20, q: "a", categoryId: 7, visible: false })
  })
})

describe("hasActiveFilters", () => {
  it.each([
    [{}, false],
    [{ page: 5 }, false],
    [{ q: "a" }, true],
    [{ categoryId: 1 }, true],
    [{ status: "visible" as const }, true],
  ])("%j → %s", (p, expected) => {
    expect(hasActiveFilters(params(p))).toBe(expected)
  })
})

describe("clampPage", () => {
  it.each([
    [2, 3, 2],
    [9, 3, 3],
    [1, 0, 1],
    [0, 3, 1],
  ])("trang %i trong %i → %i", (page, total, expected) => {
    expect(clampPage(page, total)).toBe(expected)
  })
})

describe("readListSearch", () => {
  it("giữ bộ lọc hợp lệ, bỏ phần lạ", () => {
    expect(
      readListSearch({ listSearch: "q=bia&status=hidden&page=2&la=1" })
    ).toBe("q=bia&status=hidden&page=2")
  })

  it.each([[null], [undefined], ["q=a"], [{}], [{ listSearch: 5 }]])(
    "%j → rỗng",
    (state) => {
      expect(readListSearch(state)).toBe("")
    }
  )
})
