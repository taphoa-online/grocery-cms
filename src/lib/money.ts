import { normalizeText } from "@/lib/text"
import { t } from "@/locales"

export type ParsedInteger =
  { kind: "empty" } | { kind: "invalid" } | { kind: "ok"; value: number }

const DIGITS = /^\d+$/
/** Nhóm 3 chữ số, cùng một dấu phân cách; không nhận nhóm đầu bằng 0 vì "0.500" có thể là số lẻ. */
const GROUPED = /^[1-9]\d{0,2}([., ])\d{3}(?:\1\d{3})*$/
const CURRENCY_SUFFIX = /\s*(?:vn)?[\u0111\u20AB]$|\s*vnd$/iu

/**
 * Chữ người dùng gõ hoặc dán → số nguyên không âm. Nhận "10000", "10.000", "10,000", "10 000"; `currency` cho
 * phép thêm "đ"/"₫"/"vnđ"/"vnd" ở cuối. Không chắc nghĩa ("10.5", "1.00", "1.000,5") → `invalid`, không đoán.
 */
export function parseIntegerInput(
  raw: string | null | undefined,
  { currency = false }: { currency?: boolean } = {}
): ParsedInteger {
  const text = normalizeText(raw)
  if (text === "") return { kind: "empty" }
  const body = currency ? text.replace(CURRENCY_SUFFIX, "") : text
  if (!DIGITS.test(body) && !GROUPED.test(body)) return { kind: "invalid" }
  const value = Number(body.replace(/[., ]/g, ""))
  return Number.isSafeInteger(value)
    ? { kind: "ok", value }
    : { kind: "invalid" }
}

/** Số nguyên → "1.000.000" (dấu chấm phân cách hàng nghìn, DESIGN.md 1.6). */
export function formatNumber(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".")
}

/** Tiền VND → "10.000đ". */
export function formatVnd(value: number): string {
  return t.common.vnd(formatNumber(value))
}
