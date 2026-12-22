import { DESCRIPTION_MAX, NAME_MAX } from "./limits"
import type {
  AdminCategory,
  CategoryFormField,
  CategoryFormValues,
  CreateCategoryBody,
  FormFieldErrors,
  UpdateCategoryBody,
} from "./types"

/*
 * Chuẩn hoá giống backend (CategoryNames.java): Java `[\s\p{Z}]` = khoảng trắng ASCII (\t\n\v\f\r, dấu cách)
 * + mọi ký tự phân cách Unicode (NBSP, U+2028…). Không dùng `\s` của JS vì nó rộng hơn (vd. U+FEFF).
 */
const WHITESPACE_RUN = /[\t\n\v\f\r\p{Z}]+/gu
const EDGE_WHITESPACE = /^[\t\n\v\f\r\p{Z}]+|[\t\n\v\f\r\p{Z}]+$/gu

/** Tên: NFC → gộp mọi chuỗi khoảng trắng thành một dấu cách → cắt đầu cuối. `null` → `""`. */
export function normalizeName(raw: string | null | undefined): string {
  if (!raw) return ""
  return raw.normalize("NFC").replace(WHITESPACE_RUN, " ").trim()
}

/** Mô tả: NFC → cắt khoảng trắng/dòng trống đầu cuối, giữ xuống dòng bên trong; rỗng → `null`. */
export function normalizeDescription(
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

/** Kiểm sớm trước khi gửi (đếm sau chuẩn hoá, khớp backend). Cha do ô chọn giới hạn sẵn. */
export function validateCategoryForm(v: CategoryFormValues): FormFieldErrors {
  const errors: FormFieldErrors = {}
  const name = normalizeName(v.name)
  if (name === "") errors.name = { key: "required" }
  else if (utf16Length(name) > NAME_MAX)
    errors.name = { key: "tooLong", params: { max: NAME_MAX } }

  const description = normalizeDescription(v.description)
  if (description !== null && utf16Length(description) > DESCRIPTION_MAX)
    errors.description = { key: "tooLong", params: { max: DESCRIPTION_MAX } }

  return errors
}

/** Form trống khi thêm; `presetParentId` khi mở từ "Thêm danh mục con". */
export function emptyFormValues(
  presetParentId: number | null
): CategoryFormValues {
  return { name: "", description: "", parentId: presetParentId, visible: true }
}

/** Body POST: chỉ 3 trường, đã chuẩn hoá; không gửi `visible`/`version` (backend tự đặt). */
export function buildCreatePayload(v: CategoryFormValues): CreateCategoryBody {
  return {
    name: normalizeName(v.name),
    description: normalizeDescription(v.description),
    parentId: v.parentId ?? null,
  }
}

/** Danh mục → giá trị form khi mở khung sửa (mô tả `null` → `""`). */
export function toFormValues(c: AdminCategory): CategoryFormValues {
  return {
    name: c.name,
    description: c.description ?? "",
    parentId: c.parentId ?? null,
    visible: c.visible,
  }
}

/** Body PUT: đủ 5 trường, đã chuẩn hoá; `version` là bản đã đọc khi mở khung (hoặc khi tải bản mới). */
export function buildUpdatePayload(
  v: CategoryFormValues,
  version: number
): UpdateCategoryBody {
  return { ...buildCreatePayload(v), visible: v.visible, version }
}

/** Các trường khác nhau, so sau chuẩn hoá (khác mỗi khoảng trắng thừa thì không tính). */
export function diffFormValues(
  a: CategoryFormValues,
  b: CategoryFormValues
): CategoryFormField[] {
  const diff: CategoryFormField[] = []
  if (normalizeName(a.name) !== normalizeName(b.name)) diff.push("name")
  if (
    normalizeDescription(a.description) !== normalizeDescription(b.description)
  )
    diff.push("description")
  if ((a.parentId ?? null) !== (b.parentId ?? null)) diff.push("parentId")
  if (a.visible !== b.visible) diff.push("visible")
  return diff
}

/** Có thay đổi chưa lưu không (gõ rồi xoá về như cũ → không). */
export function isFormDirty(
  initial: CategoryFormValues,
  current: CategoryFormValues
): boolean {
  return diffFormValues(initial, current).length > 0
}
