import { CLIENT_ERROR_CODES, type ApiError } from "@/lib/api/api-error"
import type { FieldError } from "@/lib/api/api-error"

import type {
  AdminCategory,
  CategoryErrorKey,
  CategoryFormField,
  CategoryOperation,
  FieldErrorKey,
  FormFieldError,
  FormFieldErrors,
  ToggleConflictOutcome,
  UiErrorDecision,
  UiErrorResult,
} from "./types"

/** Phần của ApiError mà hàm cần — test truyền object thường. */
export type ApiErrorLike = Pick<
  ApiError,
  "status" | "code" | "fieldErrors" | "traceId"
>

/** Mã lỗi backend của danh mục (../grocery-backend/docs/api/categories.md). */
export const CATEGORY_ERROR_CODES = {
  validationFailed: "VALIDATION_FAILED",
  notFound: "CATEGORY_NOT_FOUND",
  parentNotFound: "CATEGORY_PARENT_NOT_FOUND",
  invalidParent: "CATEGORY_INVALID_PARENT",
  nameDuplicated: "CATEGORY_NAME_DUPLICATED",
  versionConflict: "CATEGORY_VERSION_CONFLICT",
  orderInvalid: "CATEGORY_ORDER_INVALID",
  inUse: "CATEGORY_IN_USE",
  limitReached: "CATEGORY_LIMIT_REACHED",
} as const

/** Mã lỗi dùng chung mọi màn hình (không thuộc riêng danh mục). */
const SHARED_CODES = {
  forbidden: "AUTH_FORBIDDEN",
} as const

/** Chỉ các trường này có ô trên form; trường khác (version, id, orderedIds…) → banner. */
const FORM_FIELDS: ReadonlySet<string> = new Set<CategoryFormField>([
  "name",
  "description",
  "parentId",
])

/** `reason` ổn định của backend (ConstraintReasonMapper) → khoá câu lỗi ô. */
const REASON_KEYS: Readonly<Record<string, FieldErrorKey>> = {
  REQUIRED: "required",
  TOO_LONG: "tooLong",
}

function toFormFieldError(fe: FieldError): FormFieldError {
  const key = fe.reason ? REASON_KEYS[fe.reason] : undefined
  if (key === "tooLong" && typeof fe.params.max === "number")
    return { key, params: { max: fe.params.max } }
  if (key) return { key }
  // Lý do lạ: dùng câu của server nếu có (DESIGN.md 2.7), không thì câu chung.
  return fe.message
    ? { key: "server", serverMessage: fe.message }
    : { key: "server" }
}

/**
 * `fieldErrors[]` của 400 VALIDATION_FAILED → lỗi theo ô form + danh sách trường không có ô.
 * Một trường xuất hiện nhiều lần → lấy lỗi đầu tiên.
 */
export function mapFieldErrors(fieldErrors: readonly FieldError[]): {
  errors: FormFieldErrors
  unmatched: string[]
} {
  const errors: FormFieldErrors = {}
  const unmatched: string[] = []
  for (const fe of fieldErrors) {
    if (FORM_FIELDS.has(fe.field)) {
      const field = fe.field as CategoryFormField
      errors[field] ??= toFormFieldError(fe)
    } else if (!unmatched.includes(fe.field)) {
      unmatched.push(fe.field)
    }
  }
  return { errors, unmatched }
}

function result(
  decision: UiErrorDecision,
  refetchTree = false,
  rollbackOrder = false
): UiErrorResult {
  return { decision, refetchTree, rollbackOrder }
}

/**
 * Lỗi API của một thao tác danh mục → cách hiển thị (contracts/ui-states.md mục 1).
 * Trả khoá câu (`t.categories.errors[key]`), không trả câu chữ. Rẽ nhánh theo `code`, không đọc `detail`.
 */
export function mapCategoryError(
  error: ApiErrorLike,
  op: CategoryOperation
): UiErrorResult {
  const traceId = error.traceId ?? null
  const isForm = op === "create" || op === "update"

  const toast = (
    messageKey: CategoryErrorKey,
    opts: { retry?: boolean; refetch?: boolean; rollback?: boolean } = {}
  ) =>
    result(
      {
        kind: "toast",
        tone: "danger",
        messageKey,
        retry: opts.retry ?? false,
        traceId,
      },
      opts.refetch ?? false,
      opts.rollback ?? false
    )

  const banner = (
    tone: "danger" | "warning",
    messageKey: CategoryErrorKey,
    refetch = false
  ) => result({ kind: "banner", tone, messageKey, traceId }, refetch)

  const field = (
    name: CategoryFormField,
    key: FieldErrorKey,
    refetch = false
  ) =>
    result(
      { kind: "field", errors: { [name]: { key } }, unmatched: [] },
      refetch
    )

  // Mã lạ, 5xx, phản hồi không đọc được, hoặc mã không lẽ ra xảy ra ở thao tác này.
  const fallback = () =>
    op === "reorder"
      ? toast("server", { retry: true, refetch: true, rollback: true })
      : toast("server", { retry: true })

  // Phiên kết thúc khi đang chờ gia hạn: đã chuyển sang trang đăng nhập, không báo gì (kể cả khi tải cây).
  if (error.code === CLIENT_ERROR_CODES.sessionEnded)
    return result({ kind: "none" })

  // Lỗi dùng chung có câu riêng trong t.errors.byCode (R14). Mạng / 5xx giữ câu đã duyệt (DESIGN.md 2.7).
  if (error.code === SHARED_CODES.forbidden)
    return op === "load"
      ? banner("danger", "forbidden")
      : toast("forbidden", { rollback: op === "reorder" })

  if (op === "load") return banner("danger", "loadFailed")

  switch (error.code) {
    case CLIENT_ERROR_CODES.network:
    case CLIENT_ERROR_CODES.timeout:
      return toast("connection", { retry: true, rollback: op === "reorder" })

    case CATEGORY_ERROR_CODES.validationFailed: {
      if (isForm) {
        const mapped = mapFieldErrors(error.fieldErrors)
        return Object.keys(mapped.errors).length > 0
          ? result({ kind: "field", ...mapped })
          : banner("danger", "validationFailed")
      }
      if (op === "reorder")
        return toast("orderInvalid", { refetch: true, rollback: true })
      return toast("actionInvalid")
    }

    case CATEGORY_ERROR_CODES.nameDuplicated:
      if (isForm) return field("name", "duplicated")
      if (op === "toggle") return toast("nameDuplicated", { refetch: true })
      return fallback()

    case CATEGORY_ERROR_CODES.versionConflict:
      if (op === "update") return result({ kind: "conflict", traceId })
      // Menu dòng: không tự gửi lại; tải cây rồi toggleConflictOutcome quyết định (ui-states mục 3).
      if (op === "toggle") return result({ kind: "conflict", traceId }, true)
      return fallback()

    case CATEGORY_ERROR_CODES.inUse:
      if (op === "delete") return banner("danger", "inUse", true)
      return fallback()

    case CATEGORY_ERROR_CODES.parentNotFound:
      if (isForm) return field("parentId", "parentNotFound", true)
      if (op === "toggle") return toast("parentNotFound", { refetch: true })
      return fallback()

    case CATEGORY_ERROR_CODES.invalidParent:
      if (isForm) return field("parentId", "invalidParent", true)
      if (op === "toggle") return toast("invalidParent", { refetch: true })
      return fallback()

    case CATEGORY_ERROR_CODES.limitReached:
      if (isForm) return banner("warning", "limitReached", true)
      if (op === "toggle") return toast("limitReached", { refetch: true })
      return fallback()

    case CATEGORY_ERROR_CODES.orderInvalid:
      if (op === "reorder")
        return toast("orderInvalid", { refetch: true, rollback: true })
      return fallback()

    case CATEGORY_ERROR_CODES.notFound:
      if (op === "update" || op === "delete" || op === "toggle")
        return result({ kind: "gone", traceId }, true)
      if (op === "reorder")
        return toast("orderParentGone", { refetch: true, rollback: true })
      return fallback()

    default:
      return fallback()
  }
}

/**
 * Ẩn/hiện từ menu dòng gặp 409: sau khi tải lại, so bản mới với ý muốn (research R7). Không gửi lại.
 * Bản mới đã đúng ý → `already-applied`; khác → `changed`; không còn danh mục → `gone`.
 */
export function toggleConflictOutcome(
  intendedVisible: boolean,
  latest: AdminCategory | null
): ToggleConflictOutcome {
  if (!latest) return "gone"
  return latest.visible === intendedVisible ? "already-applied" : "changed"
}
