import { parseIntegerInput } from "@/lib/money"

import { STOCK_MAX, STOCK_MIN } from "./limits"
import { validateInteger } from "./product-form"
import type { ProductFieldError, ProductStock, UpdateStockBody } from "./types"

/** Kiểm ô "Số tồn mới": bắt buộc, số nguyên 0 – 1.000.000. */
export function validateStock(raw: string): ProductFieldError | undefined {
  return validateInteger(raw, {
    min: STOCK_MIN,
    max: STOCK_MAX,
    required: true,
  })
}

/** Body chỉnh tồn; `version` là phiên bản TỒN KHO. Phải qua `validateStock` trước. */
export function buildStockBody(
  raw: string,
  stock: Pick<ProductStock, "version">
): UpdateStockBody {
  const parsed = parseIntegerInput(raw)
  if (parsed.kind !== "ok")
    throw new Error("Stock must be validated before building a body")
  return { quantity: parsed.value, version: stock.version }
}
