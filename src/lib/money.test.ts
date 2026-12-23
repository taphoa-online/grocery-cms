import { describe, expect, it } from "vitest"

import { formatNumber, formatVnd, parseIntegerInput } from "./money"

describe("parseIntegerInput", () => {
  it.each([
    ["10000", 10000],
    ["10.000", 10000],
    ["10,000", 10000],
    ["10 000", 10000],
    ["10\u00A0000", 10000],
    ["1.000.000", 1000000],
    ["  50 ", 50],
    ["0", 0],
    ["007", 7],
  ])("%j → %i", (raw, value) => {
    expect(parseIntegerInput(raw)).toEqual({ kind: "ok", value })
  })

  it.each([
    ["10.000đ", 10000],
    ["10,000 đ", 10000],
    ["1.000.000₫", 1000000],
    ["12000 VND", 12000],
    ["12000vnđ", 12000],
  ])("tiền %j → %i", (raw, value) => {
    expect(parseIntegerInput(raw, { currency: true })).toEqual({
      kind: "ok",
      value,
    })
  })

  it.each([
    "10.5",
    "1.00",
    "0.500",
    "1.000,5",
    "1.000,000",
    "10.0000",
    "-5",
    "+5",
    "1e3",
    "abc",
    "đ",
    "10đ", // số lượng không nhận đơn vị tiền
    "99999999999999999999",
  ])("%j → sai, không đoán", (raw) => {
    expect(parseIntegerInput(raw)).toEqual({ kind: "invalid" })
  })

  it.each(["đ", "10.5đ", "10đ đ"])("tiền %j → sai", (raw) => {
    expect(parseIntegerInput(raw, { currency: true }).kind).toBe("invalid")
  })

  it.each([[""], ["   "], ["\n"], [null], [undefined]])("%j → rỗng", (raw) => {
    expect(parseIntegerInput(raw)).toEqual({ kind: "empty" })
  })
})

describe("formatNumber / formatVnd", () => {
  it.each([
    [0, "0"],
    [999, "999"],
    [1000, "1.000"],
    [10000, "10.000"],
    [1_000_000_000, "1.000.000.000"],
  ])("%i → %s", (value, text) => {
    expect(formatNumber(value)).toBe(text)
    expect(formatVnd(value)).toBe(`${text}đ`)
  })
})
