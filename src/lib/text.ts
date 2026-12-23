/*
 * Chuẩn hoá giống backend (Texts.java): Java `[\s\p{Z}]` = khoảng trắng ASCII (\t\n\v\f\r, dấu cách)
 * + mọi ký tự phân cách Unicode (NBSP, U+2028…). Không dùng `\s` của JS vì nó rộng hơn (vd. U+FEFF).
 */
const WHITESPACE_RUN = /[\t\n\v\f\r\p{Z}]+/gu
const EDGE_WHITESPACE = /^[\t\n\v\f\r\p{Z}]+|[\t\n\v\f\r\p{Z}]+$/gu

/** Chữ một dòng (tên, đơn vị…): NFC → gộp mọi chuỗi khoảng trắng thành một dấu cách → cắt đầu cuối. `null` → `""`. */
export function normalizeText(raw: string | null | undefined): string {
  if (!raw) return ""
  return raw.normalize("NFC").replace(WHITESPACE_RUN, " ").trim()
}

/** Chữ nhiều dòng (mô tả): NFC → cắt khoảng trắng/dòng trống đầu cuối, giữ xuống dòng bên trong; rỗng → `null`. */
export function normalizeMultiline(
  raw: string | null | undefined
): string | null {
  if (!raw) return null
  const trimmed = raw.normalize("NFC").replace(EDGE_WHITESPACE, "")
  return trimmed === "" ? null : trimmed
}

/** Độ dài theo đơn vị UTF-16 (như `String.length()` của Java) — emoji 😀 tính 2. */
export function utf16Length(s: string): number {
  return s.length
}
