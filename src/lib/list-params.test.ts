import { describe, expect, it } from "vitest"

import {
  clampPage,
  normalizeQuery,
  pageRange,
  parsePage,
  parsePositiveInt,
} from "./list-params"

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

describe("parsePage", () => {
  it.each([
    ["1", 1],
    ["100000", 100000],
    ["100001", 1],
    ["0", 1],
    ["abc", 1],
    [null, 1],
  ])("%j → %i", (raw, expected) => {
    expect(parsePage(raw)).toBe(expected)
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

describe("pageRange", () => {
  it.each([
    [1, 20, 20, { from: 1, to: 20 }],
    [3, 20, 17, { from: 41, to: 57 }],
    [1, 20, 0, { from: 0, to: 0 }],
  ])("trang %i cỡ %i có %i dòng", (page, size, count, expected) => {
    expect(pageRange(page, size, count)).toEqual(expected)
  })
})
