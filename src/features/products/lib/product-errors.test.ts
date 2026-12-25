import { describe, expect, it } from "vitest"

import type { FieldError } from "@/lib/api/api-error"
import type { ApiErrorLike } from "@/lib/api/to-api-error"
import { t } from "@/locales"

import {
  mapProductError,
  mapProductFieldErrors,
  toggleConflictOutcome,
} from "./product-errors"
import type {
  ProductErrorDecision,
  ProductErrorKey,
  ProductOperation,
  ProductRefetch,
} from "./types"

const err = (
  code: string,
  extra: Partial<ApiErrorLike> = {}
): ApiErrorLike => ({
  status: 400,
  code,
  fieldErrors: [],
  traceId: "t-1",
  ...extra,
})
const fe = (
  field: string,
  reason: string | null,
  params: Record<string, unknown> = {},
  message: string | null = null
): FieldError => ({ field, reason, message, params })

const toast = (
  messageKey: ProductErrorKey,
  retry = false
): ProductErrorDecision => ({
  kind: "toast",
  messageKey,
  retry,
  traceId: "t-1",
})
const banner = (messageKey: ProductErrorKey): ProductErrorDecision => ({
  kind: "banner",
  messageKey,
  traceId: "t-1",
})
const conflict: ProductErrorDecision = { kind: "conflict", traceId: "t-1" }
const gone: ProductErrorDecision = { kind: "gone", traceId: "t-1" }

const ALL_OPS: ProductOperation[] = [
  "load",
  "create",
  "update",
  "toggle",
  "stock",
  "delete",
  "image-order",
  "image-delete",
]

describe("mapProductError", () => {
  it.each(ALL_OPS)("SESSION_ENDED khi %s → không hiện gì", (op) => {
    expect(mapProductError(err("SESSION_ENDED"), op)).toEqual({
      decision: { kind: "none" },
      refetch: "none",
    })
  })

  it.each(ALL_OPS)(
    "PRODUCT_NOT_FOUND khi %s → gone, tải lại danh sách",
    (op) => {
      expect(mapProductError(err("PRODUCT_NOT_FOUND"), op)).toEqual({
        decision: gone,
        refetch: "lists",
      })
    }
  )

  it.each<[string, ProductOperation, ProductErrorDecision, ProductRefetch]>([
    ["AUTH_FORBIDDEN", "load", banner("forbidden"), "none"],
    ["AUTH_FORBIDDEN", "update", toast("forbidden"), "none"],
    ["NETWORK_ERROR", "load", banner("loadFailed"), "none"],
    ["INTERNAL_ERROR", "load", banner("loadFailed"), "none"],
    ["NETWORK_ERROR", "create", toast("createUncertain", true), "none"],
    ["TIMEOUT", "create", toast("createUncertain", true), "none"],
    ["NETWORK_ERROR", "update", toast("connection", true), "none"],
    ["TIMEOUT", "stock", toast("connection", true), "none"],
    ["NETWORK_ERROR", "delete", toast("connection", true), "none"],
    ["PRODUCT_IN_USE", "delete", banner("inUse"), "none"],
    ["PRODUCT_IN_USE", "update", toast("server", true), "none"],
    ["NETWORK_ERROR", "image-order", toast("connection", true), "none"],
    ["PRODUCT_VERSION_CONFLICT", "update", conflict, "none"],
    ["PRODUCT_VERSION_CONFLICT", "toggle", conflict, "lists"],
    ["PRODUCT_STOCK_CONFLICT", "stock", conflict, "none"],
    ["PRODUCT_NAME_DUPLICATED", "toggle", toast("nameDuplicated"), "lists"],
    ["PRODUCT_SKU_DUPLICATED", "toggle", toast("skuDuplicated"), "lists"],
    [
      "PRODUCT_BARCODE_DUPLICATED",
      "toggle",
      toast("barcodeDuplicated"),
      "lists",
    ],
    [
      "PRODUCT_CATEGORY_NOT_FOUND",
      "toggle",
      toast("categoryNotFound"),
      "lists",
    ],
    [
      "PRODUCT_IMAGE_ORDER_INVALID",
      "image-order",
      toast("orderInvalid"),
      "images",
    ],
    ["VALIDATION_FAILED", "image-order", toast("orderInvalid"), "images"],
    [
      "PRODUCT_IMAGE_NOT_FOUND",
      "image-delete",
      toast("imageNotFound"),
      "images",
    ],
    ["VALIDATION_FAILED", "toggle", toast("actionInvalid"), "lists"],
    ["VALIDATION_FAILED", "delete", toast("actionInvalid"), "lists"],
    ["VALIDATION_FAILED", "create", banner("validationFailed"), "none"],
    // Mã không lẽ ra xảy ra ở thao tác này, mã lạ
    ["PRODUCT_STOCK_CONFLICT", "update", toast("server", true), "none"],
    ["PRODUCT_VERSION_CONFLICT", "stock", toast("server", true), "none"],
    ["PRODUCT_NAME_DUPLICATED", "delete", toast("server", true), "none"],
    [
      "PRODUCT_IMAGE_STORE_UNAVAILABLE",
      "image-delete",
      toast("server", true),
      "none",
    ],
    ["INTERNAL_ERROR", "create", toast("server", true), "none"],
    ["SOMETHING_NEW", "update", toast("server", true), "none"],
  ])("%s khi %s", (code, op, decision, refetch) => {
    expect(mapProductError(err(code), op)).toEqual({ decision, refetch })
  })

  it.each([
    ["PRODUCT_NAME_DUPLICATED", "name", "duplicated", "none"],
    ["PRODUCT_SKU_DUPLICATED", "sku", "duplicated", "none"],
    ["PRODUCT_BARCODE_DUPLICATED", "barcode", "duplicated", "none"],
    [
      "PRODUCT_CATEGORY_NOT_FOUND",
      "categoryId",
      "categoryNotFound",
      "categories",
    ],
  ] as const)("%s ở form → lỗi ô %s", (code, field, key, refetch) => {
    for (const op of ["create", "update"] as const)
      expect(mapProductError(err(code), op)).toEqual({
        decision: {
          kind: "field",
          errors: { [field]: { key } },
          unmatched: [],
        },
        refetch,
      })
  })

  it("VALIDATION_FAILED có trường khớp ô và trường lạ", () => {
    const result = mapProductError(
      err("VALIDATION_FAILED", {
        fieldErrors: [
          fe("price", "MIN", { min: 1 }),
          fe("version", "REQUIRED"),
        ],
      }),
      "update"
    )
    expect(result.decision).toEqual({
      kind: "field",
      errors: { price: { key: "min", min: 1 } },
      unmatched: ["version"],
    })
  })

  it("`stock` không có ô khi sửa → banner; `quantity` gắn vào hộp chỉnh tồn", () => {
    const stock = err("VALIDATION_FAILED", {
      fieldErrors: [fe("stock", "MIN", { min: 0 })],
    })
    expect(mapProductError(stock, "update").decision.kind).toBe("banner")
    expect(mapProductError(stock, "create").decision.kind).toBe("field")
    expect(
      mapProductError(
        err("VALIDATION_FAILED", { fieldErrors: [fe("quantity", "REQUIRED")] }),
        "stock"
      ).decision
    ).toMatchObject({ errors: { quantity: { key: "required" } } })
  })

  it("thiếu traceId → null", () => {
    expect(
      mapProductError(err("X", { traceId: null }), "delete").decision
    ).toMatchObject({ traceId: null })
    expect(
      mapProductError(err("PRODUCT_IN_USE", { traceId: null }), "delete")
        .decision
    ).toEqual({ kind: "banner", messageKey: "inUse", traceId: null })
  })

  it("mọi khoá câu đều có chữ", () => {
    for (const text of Object.values(t.products.errors))
      expect(text).not.toBe("")
  })
})

describe("mapProductFieldErrors", () => {
  const fields = ["name", "price"] as const

  it.each([
    [fe("name", "REQUIRED"), { key: "required" }],
    [fe("name", "TOO_LONG", { max: 200 }), { key: "tooLong", max: 200 }],
    [fe("name", "MIN", { min: 1 }), { key: "min", min: 1 }],
    [fe("name", "MAX", { max: 9 }), { key: "max", max: 9 }],
    [fe("name", "INVALID_FORMAT"), { key: "invalidFormat" }],
    [fe("name", "INVALID_TYPE"), { key: "invalidFormat" }],
    [fe("name", "TOO_LONG"), { key: "server", message: null }], // thiếu max
    [fe("name", "NEW", {}, "Sai"), { key: "server", message: "Sai" }],
    [fe("name", null), { key: "server", message: null }],
  ])("%j", (input, expected) => {
    expect(mapProductFieldErrors([input], fields).errors.name).toEqual(expected)
  })

  it("trùng trường lấy lỗi đầu; trường lạ gom một lần; mảng rỗng", () => {
    expect(
      mapProductFieldErrors(
        [
          fe("price", "REQUIRED"),
          fe("price", "MIN", { min: 1 }),
          fe("x", null),
          fe("x", null),
        ],
        fields
      )
    ).toEqual({ errors: { price: { key: "required" } }, unmatched: ["x"] })
    expect(mapProductFieldErrors([], fields)).toEqual({
      errors: {},
      unmatched: [],
    })
  })
})

describe("toggleConflictOutcome", () => {
  it.each([
    [false, { visible: false }, "already-applied"],
    [true, { visible: true }, "already-applied"],
    [false, { visible: true }, "changed"],
    [true, null, "gone"],
  ] as const)("muốn %s, bản mới %j → %s", (next, latest, outcome) => {
    expect(toggleConflictOutcome(next, latest)).toBe(outcome)
  })
})
