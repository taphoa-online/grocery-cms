import { formatNumber, parseIntegerInput } from "@/lib/money"
import { normalizeMultiline, normalizeText, utf16Length } from "@/lib/text"

import {
  BRAND_MAX,
  DESCRIPTION_MAX,
  NAME_MAX,
  PRICE_MAX,
  PRICE_MIN,
  SKU_MAX,
  STOCK_MAX,
  STOCK_MIN,
  UNIT_MAX,
} from "./limits"
import type {
  AdminProduct,
  CreateProductBody,
  ProductFieldError,
  ProductFieldErrors,
  ProductFormField,
  ProductFormMode,
  ProductFormValues,
  UpdateProductBody,
} from "./types"

const SKU = /^[A-Z0-9._-]+$/
const BARCODE = /^[0-9]{8,14}$/

/** SKU như backend lưu: gộp khoảng trắng, chữ hoa. */
export const normalizeSku = (raw: string) => normalizeText(raw).toUpperCase()

export function emptyProductForm(): ProductFormValues {
  return {
    name: "",
    categoryId: null,
    unit: "",
    price: "",
    stock: "",
    sku: "",
    barcode: "",
    brand: "",
    description: "",
    visible: true,
  }
}

/** Sản phẩm → giá trị form. Chỉ nhận `AdminProduct`: dòng danh sách thiếu mô tả. */
export function toProductForm(p: AdminProduct): ProductFormValues {
  return {
    name: p.name,
    categoryId: p.categoryId,
    unit: p.unit,
    price: formatNumber(p.price),
    stock: "",
    sku: p.sku,
    barcode: p.barcode ?? "",
    brand: p.brand ?? "",
    description: p.description ?? "",
    visible: p.visible,
  }
}

/** Kiểm một ô số nguyên trong khoảng cho phép. */
export function validateInteger(
  raw: string,
  range: { min: number; max: number; required: boolean; currency?: boolean }
): ProductFieldError | undefined {
  const parsed = parseIntegerInput(raw, { currency: range.currency })
  if (parsed.kind === "empty")
    return range.required ? { key: "required" } : undefined
  if (parsed.kind === "invalid") return { key: "invalidFormat" }
  if (parsed.value < range.min) return { key: "min", min: range.min }
  if (parsed.value > range.max) return { key: "max", max: range.max }
  return undefined
}

function validateText(
  text: string,
  { max, required = false }: { max: number; required?: boolean }
): ProductFieldError | undefined {
  if (text === "") return required ? { key: "required" } : undefined
  return utf16Length(text) > max ? { key: "tooLong", max } : undefined
}

/** Kiểm sớm trước khi gửi (data-model.md mục 3), sau chuẩn hoá như backend. */
export function validateProductForm(
  v: ProductFormValues,
  mode: ProductFormMode
): ProductFieldErrors {
  const sku = normalizeSku(v.sku)
  const barcode = normalizeText(v.barcode)
  const found: ProductFieldErrors = {
    name: validateText(normalizeText(v.name), {
      max: NAME_MAX,
      required: true,
    }),
    categoryId: v.categoryId === null ? { key: "required" } : undefined,
    unit: validateText(normalizeText(v.unit), {
      max: UNIT_MAX,
      required: true,
    }),
    price: validateInteger(v.price, {
      min: PRICE_MIN,
      max: PRICE_MAX,
      required: true,
      currency: true,
    }),
    stock:
      mode === "create"
        ? validateInteger(v.stock, {
            min: STOCK_MIN,
            max: STOCK_MAX,
            required: false,
          })
        : undefined,
    sku:
      validateText(sku, { max: SKU_MAX, required: mode === "edit" }) ??
      (sku !== "" && !SKU.test(sku) ? { key: "invalidFormat" } : undefined),
    barcode:
      barcode !== "" && !BARCODE.test(barcode)
        ? { key: "invalidFormat" }
        : undefined,
    brand: validateText(normalizeText(v.brand), { max: BRAND_MAX }),
    description: validateText(normalizeMultiline(v.description) ?? "", {
      max: DESCRIPTION_MAX,
    }),
  }
  return Object.fromEntries(
    Object.entries(found).filter(([, error]) => error !== undefined)
  )
}

const orNull = (text: string) => (text === "" ? null : text)

/** Phần chung của body tạo và sửa. Form phải qua `validateProductForm` trước: giá sai thì dừng, không đoán. */
function infoBody(v: ProductFormValues) {
  const price = parseIntegerInput(v.price, { currency: true })
  if (price.kind !== "ok" || v.categoryId === null)
    throw new Error("Product form must be validated before building a body")
  return {
    name: normalizeText(v.name),
    categoryId: v.categoryId,
    unit: normalizeText(v.unit),
    price: price.value,
    barcode: orNull(normalizeText(v.barcode)),
    description: normalizeMultiline(v.description),
    brand: orNull(normalizeText(v.brand)),
    visible: v.visible,
  }
}

/** Body POST: ô tuỳ chọn để trống → `null` (SKU trống thì máy chủ tự sinh), tồn trống → 0. */
export function buildCreateBody(v: ProductFormValues): CreateProductBody {
  const stock = parseIntegerInput(v.stock)
  if (stock.kind === "invalid")
    throw new Error("Product form must be validated before building a body")
  return {
    ...infoBody(v),
    sku: orNull(normalizeSku(v.sku)),
    stock: stock.kind === "ok" ? stock.value : 0,
  }
}

/** Body PUT: đủ trường, không có `stock`; `version` là phiên bản THÔNG TIN đã đọc. */
export function buildUpdateBody(
  v: ProductFormValues,
  version: number
): UpdateProductBody {
  return { ...infoBody(v), sku: normalizeSku(v.sku), version }
}

/**
 * Ẩn/hiện từ menu dòng: gửi lại nguyên mọi trường của bản vừa đọc, chỉ đổi `visible`. Tham số là `AdminProduct`
 * nên không truyền nhầm dòng danh sách được (thiếu mô tả = xoá trắng mô tả).
 */
export function buildVisibilityBody(
  p: AdminProduct,
  visible: boolean
): UpdateProductBody {
  return {
    name: p.name,
    categoryId: p.categoryId,
    unit: p.unit,
    price: p.price,
    barcode: p.barcode,
    description: p.description,
    brand: p.brand,
    sku: p.sku,
    visible,
    version: p.version,
  }
}

/** Số viết khác kiểu ("10.000", "10000đ") coi là một; chữ không hiểu được thì so nguyên chữ. */
function comparableNumber(raw: string): string {
  const parsed = parseIntegerInput(raw, { currency: true })
  return parsed.kind === "ok" ? String(parsed.value) : normalizeText(raw)
}

const COMPARABLE: Record<
  ProductFormField,
  (v: ProductFormValues) => string | number | boolean | null
> = {
  name: (v) => normalizeText(v.name),
  categoryId: (v) => v.categoryId,
  unit: (v) => normalizeText(v.unit),
  price: (v) => comparableNumber(v.price),
  stock: (v) => comparableNumber(v.stock),
  sku: (v) => normalizeSku(v.sku),
  barcode: (v) => normalizeText(v.barcode),
  brand: (v) => normalizeText(v.brand),
  description: (v) => normalizeMultiline(v.description),
  visible: (v) => v.visible,
}

/** Các trường khác nhau theo thứ tự trên form, so sau chuẩn hoá. */
export function diffProductForm(
  a: ProductFormValues,
  b: ProductFormValues
): ProductFormField[] {
  return (Object.keys(COMPARABLE) as ProductFormField[]).filter(
    (field) => COMPARABLE[field](a) !== COMPARABLE[field](b)
  )
}

/** Có thay đổi chưa lưu không (gõ rồi xoá về như cũ → không). */
export function isProductFormDirty(
  initial: ProductFormValues,
  current: ProductFormValues
): boolean {
  return diffProductForm(initial, current).length > 0
}
