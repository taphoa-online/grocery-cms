import { describe, expect, it } from "vitest"

import { buildStockBody, validateStock } from "./stock-form"

describe("validateStock", () => {
  it.each([
    ["0", undefined],
    ["80", undefined],
    ["1.000.000", undefined],
    ["1.000.001", { key: "max", max: 1_000_000 }],
    ["", { key: "required" }],
    ["  ", { key: "required" }],
    ["-1", { key: "invalidFormat" }],
    ["2.5", { key: "invalidFormat" }],
    ["80đ", { key: "invalidFormat" }],
  ])("%j → %j", (raw, expected) => {
    expect(validateStock(raw)).toEqual(expected)
  })
})

describe("buildStockBody", () => {
  it("số đã đọc + version tồn kho", () => {
    expect(buildStockBody("1.500", { version: 9 })).toEqual({
      quantity: 1500,
      version: 9,
    })
  })

  it("chưa kiểm → dừng", () => {
    expect(() => buildStockBody("", { version: 1 })).toThrow()
  })
})
