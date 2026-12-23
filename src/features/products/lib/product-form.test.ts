import { describe, expect, it } from "vitest"

import { makeProduct } from "../test/product-fixtures"
import {
  buildCreateBody,
  buildUpdateBody,
  buildVisibilityBody,
  diffProductForm,
  emptyProductForm,
  isProductFormDirty,
  toProductForm,
  validateProductForm,
} from "./product-form"
import type { ProductFormValues } from "./types"

const values = (p: Partial<ProductFormValues> = {}): ProductFormValues => ({
  ...emptyProductForm(),
  name: "Coca-Cola lon 330ml",
  categoryId: 1,
  unit: "lon",
  price: "10.000",
  ...p,
})

describe("emptyProductForm / toProductForm", () => {
  it("form trống: hiện với khách sẵn, chưa chọn danh mục", () => {
    expect(emptyProductForm()).toMatchObject({
      name: "",
      categoryId: null,
      stock: "",
      visible: true,
    })
  })

  it("null → chuỗi rỗng; giá có dấu phân cách", () => {
    expect(
      toProductForm(makeProduct({ id: 1, price: 1200000, visible: false }))
    ).toMatchObject({
      price: "1.200.000",
      barcode: "",
      brand: "",
      description: "",
      visible: false,
    })
  })
})

describe("validateProductForm", () => {
  it("chỉ ô bắt buộc → đạt khi tạo; khi sửa thì SKU bắt buộc", () => {
    expect(validateProductForm(values(), "create")).toEqual({})
    expect(validateProductForm(values(), "edit")).toEqual({
      sku: { key: "required" },
    })
  })

  it("form trống → đúng 4 ô bắt buộc", () => {
    expect(validateProductForm(emptyProductForm(), "create")).toEqual({
      name: { key: "required" },
      categoryId: { key: "required" },
      unit: { key: "required" },
      price: { key: "required" },
    })
  })

  it.each<[Partial<ProductFormValues>, object]>([
    [{ name: "   " }, { name: { key: "required" } }],
    [{ name: "a".repeat(200) }, {}],
    [{ name: "a".repeat(201) }, { name: { key: "tooLong", max: 200 } }],
    [{ unit: "a".repeat(30) }, {}],
    [{ unit: "a".repeat(31) }, { unit: { key: "tooLong", max: 30 } }],
    [{ price: "1" }, {}],
    [{ price: "0" }, { price: { key: "min", min: 1 } }],
    [{ price: "-5" }, { price: { key: "invalidFormat" } }],
    [{ price: "10.5" }, { price: { key: "invalidFormat" } }],
    [{ price: "10,000đ" }, {}],
    [{ price: "1.000.000.000" }, {}],
    [{ price: "1000000001" }, { price: { key: "max", max: 1_000_000_000 } }],
    [{ stock: "0" }, {}],
    [{ stock: "1.000.000" }, {}],
    [{ stock: "1000001" }, { stock: { key: "max", max: 1_000_000 } }],
    [{ stock: "2.5" }, { stock: { key: "invalidFormat" } }],
    [{ sku: "ab-1._" }, {}],
    [{ sku: "AB 1" }, { sku: { key: "invalidFormat" } }],
    [{ sku: "MÃ1" }, { sku: { key: "invalidFormat" } }],
    [{ sku: "A".repeat(50) }, {}],
    [{ sku: "A".repeat(51) }, { sku: { key: "tooLong", max: 50 } }],
    [{ barcode: "1234567" }, { barcode: { key: "invalidFormat" } }],
    [{ barcode: "12345678" }, {}],
    [{ barcode: "12345678901234" }, {}],
    [{ barcode: "123456789012345" }, { barcode: { key: "invalidFormat" } }],
    [{ barcode: "1234567a" }, { barcode: { key: "invalidFormat" } }],
    [{ brand: "a".repeat(101) }, { brand: { key: "tooLong", max: 100 } }],
    [{ description: `\n${"a".repeat(5000)}\n` }, {}],
    [
      { description: "a".repeat(5001) },
      { description: { key: "tooLong", max: 5000 } },
    ],
  ])("%j", (change, expected) => {
    expect(validateProductForm(values(change), "create")).toEqual(expected)
  })

  it("khi sửa không kiểm ô tồn (không có trên form)", () => {
    expect(
      validateProductForm(values({ sku: "A1", stock: "abc" }), "edit")
    ).toEqual({})
  })
})

describe("buildCreateBody", () => {
  it("ô tuỳ chọn trống → null, tồn trống → 0", () => {
    expect(buildCreateBody(values({ barcode: "  " }))).toEqual({
      name: "Coca-Cola lon 330ml",
      categoryId: 1,
      unit: "lon",
      price: 10000,
      stock: 0,
      sku: null,
      barcode: null,
      description: null,
      brand: null,
      visible: true,
    })
  })

  it("chuẩn hoá: khoảng trắng, SKU chữ hoa, mô tả giữ xuống dòng", () => {
    expect(
      buildCreateBody(
        values({
          name: "  Coca   lon ",
          sku: " ab-1 ",
          stock: "1.500",
          description: "\nDòng 1\nDòng 2\n",
        })
      )
    ).toMatchObject({
      name: "Coca lon",
      sku: "AB-1",
      stock: 1500,
      description: "Dòng 1\nDòng 2",
    })
  })

  it("form chưa kiểm → dừng, không gửi giá đoán mò", () => {
    expect(() => buildCreateBody(values({ price: "10.5" }))).toThrow()
    expect(() => buildCreateBody(values({ stock: "x" }))).toThrow()
    expect(() => buildCreateBody(values({ categoryId: null }))).toThrow()
  })
})

describe("buildUpdateBody", () => {
  it("đủ trường, có version, không có stock", () => {
    const body = buildUpdateBody(values({ sku: "a1", stock: "99" }), 7)
    expect(body).toEqual({
      name: "Coca-Cola lon 330ml",
      categoryId: 1,
      unit: "lon",
      price: 10000,
      sku: "A1",
      barcode: null,
      description: null,
      brand: null,
      visible: true,
      version: 7,
    })
    expect(body).not.toHaveProperty("stock")
  })
})

describe("buildVisibilityBody", () => {
  it("giữ nguyên mọi trường, chỉ đổi visible; dùng version thông tin", () => {
    const product = makeProduct({
      id: 5,
      description: "Dòng 1\n\nDòng 2",
      brand: null,
      barcode: null,
      version: 3,
      stock: { version: 9 },
    })
    expect(buildVisibilityBody(product, false)).toEqual({
      name: product.name,
      categoryId: product.categoryId,
      unit: product.unit,
      price: product.price,
      sku: product.sku,
      barcode: null,
      brand: null,
      description: "Dòng 1\n\nDòng 2",
      visible: false,
      version: 3,
    })
  })
})

describe("diffProductForm / isProductFormDirty", () => {
  const base = values({ sku: "AB1", description: "a\nb" })

  it.each<Partial<ProductFormValues>>([
    { name: " Coca-Cola  lon 330ml " },
    { price: "10000đ" },
    { sku: "ab1" },
    { description: "\na\nb " },
  ])("%j → không tính là đổi", (change) => {
    expect(isProductFormDirty(base, { ...base, ...change })).toBe(false)
  })

  it("liệt kê trường đổi theo thứ tự form", () => {
    expect(
      diffProductForm(base, {
        ...base,
        visible: false,
        price: "12.000",
        name: "Pepsi",
        categoryId: 2,
      })
    ).toEqual(["name", "categoryId", "price", "visible"])
  })

  it("chữ không phải số vẫn tính là đổi", () => {
    expect(diffProductForm(base, { ...base, price: "abc" })).toEqual(["price"])
    expect(diffProductForm(base, { ...base, stock: "5" })).toEqual(["stock"])
  })
})
