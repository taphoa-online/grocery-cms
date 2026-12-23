import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import { productFieldErrorText } from "./field-error-text"

const texts = t.products.form.fieldErrors

describe("productFieldErrorText", () => {
  it.each([
    ["name", undefined, undefined],
    ["name", { key: "required" }, texts.required.name],
    ["quantity", { key: "required" }, texts.required.quantity],
    ["description", { key: "tooLong", max: 5000 }, texts.tooLong("5.000")],
    ["price", { key: "min", min: 1 }, texts.min("1đ")],
    ["price", { key: "max", max: 1000000000 }, texts.max("1.000.000.000đ")],
    ["stock", { key: "max", max: 1000000 }, texts.max("1.000.000")],
    ["barcode", { key: "invalidFormat" }, texts.invalidFormat.barcode],
    ["name", { key: "invalidFormat" }, texts.server],
    ["sku", { key: "duplicated" }, texts.duplicated.sku],
    ["brand", { key: "duplicated" }, texts.server],
    ["categoryId", { key: "categoryNotFound" }, texts.categoryNotFound],
    ["name", { key: "server", message: "Sai" }, "Sai"],
    ["name", { key: "server", message: null }, texts.server],
  ] as const)("%s %j", (field, error, expected) => {
    expect(productFieldErrorText(field, error)).toBe(expected)
  })
})
