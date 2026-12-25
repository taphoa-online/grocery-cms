import { CLIENT_ERROR_CODES, type FieldError } from "@/lib/api/api-error"
import type { ApiErrorLike } from "@/lib/api/to-api-error"

import type {
  AdminProduct,
  ProductErrorField,
  ProductErrorKey,
  ProductErrorResult,
  ProductFieldError,
  ProductFieldErrors,
  ProductOperation,
  ProductRefetch,
  ToggleOutcome,
} from "./types"

/** Mã lỗi backend của sản phẩm (../grocery-backend/docs/api/products.md). */
export const PRODUCT_ERROR_CODES = {
  validationFailed: "VALIDATION_FAILED",
  notFound: "PRODUCT_NOT_FOUND",
  inUse: "PRODUCT_IN_USE",
  categoryNotFound: "PRODUCT_CATEGORY_NOT_FOUND",
  nameDuplicated: "PRODUCT_NAME_DUPLICATED",
  skuDuplicated: "PRODUCT_SKU_DUPLICATED",
  barcodeDuplicated: "PRODUCT_BARCODE_DUPLICATED",
  versionConflict: "PRODUCT_VERSION_CONFLICT",
  stockConflict: "PRODUCT_STOCK_CONFLICT",
  imageNotFound: "PRODUCT_IMAGE_NOT_FOUND",
  imageInvalid: "PRODUCT_IMAGE_INVALID",
  imageLimitReached: "PRODUCT_IMAGE_LIMIT_REACHED",
  imageOrderInvalid: "PRODUCT_IMAGE_ORDER_INVALID",
  imageStoreUnavailable: "PRODUCT_IMAGE_STORE_UNAVAILABLE",
  payloadTooLarge: "PAYLOAD_TOO_LARGE",
  forbidden: "AUTH_FORBIDDEN",
} as const

const CREATE_FIELDS: readonly ProductErrorField[] = [
  "name",
  "categoryId",
  "unit",
  "price",
  "stock",
  "sku",
  "barcode",
  "brand",
  "description",
]

/** Ô có trên màn hình của từng thao tác; trường khác (vd. `version`) → thông báo cấp form. */
const FIELDS: Partial<Record<ProductOperation, readonly ProductErrorField[]>> =
  {
    create: CREATE_FIELDS,
    update: CREATE_FIELDS.filter((field) => field !== "stock"),
    stock: ["quantity"],
  }

function toFieldError(fe: FieldError): ProductFieldError {
  const { max, min } = fe.params
  switch (fe.reason) {
    case "REQUIRED":
      return { key: "required" }
    case "TOO_LONG":
      if (typeof max === "number") return { key: "tooLong", max }
      break
    case "MIN":
      if (typeof min === "number") return { key: "min", min }
      break
    case "MAX":
      if (typeof max === "number") return { key: "max", max }
      break
    case "INVALID_FORMAT":
    case "INVALID_TYPE":
      return { key: "invalidFormat" }
  }
  return { key: "server", message: fe.message }
}

/** `errors[]` của 400 → lỗi theo ô + trường không có ô. Một trường nhiều lỗi → lấy lỗi đầu. */
export function mapProductFieldErrors(
  fieldErrors: readonly FieldError[],
  fields: readonly ProductErrorField[]
): { errors: ProductFieldErrors; unmatched: string[] } {
  const errors: ProductFieldErrors = {}
  const unmatched: string[] = []
  for (const fe of fieldErrors) {
    const field = fields.find((f) => f === fe.field)
    if (field) errors[field] ??= toFieldError(fe)
    else if (!unmatched.includes(fe.field)) unmatched.push(fe.field)
  }
  return { errors, unmatched }
}

/**
 * Lỗi API của một thao tác sản phẩm → cách hiển thị và dữ liệu cần tải lại (contracts/ui-states.md mục 3, 5).
 * Rẽ nhánh theo `code`, không đọc `detail`. Lỗi tải ảnh lên: xem `uploadFailure`.
 */
export function mapProductError(
  error: ApiErrorLike,
  op: ProductOperation
): ProductErrorResult {
  const traceId = error.traceId ?? null
  const isForm = op === "create" || op === "update"
  // Ảnh có thể đã đổi: thao tác ảnh lỗi khó hiểu thì tải lại ảnh; menu dòng thì tải lại danh sách.
  const staleData: ProductRefetch =
    op === "toggle" || op === "delete" ? "lists" : "none"

  const toast = (
    messageKey: ProductErrorKey,
    { retry = false, refetch = "none" as ProductRefetch } = {}
  ): ProductErrorResult => ({
    decision: { kind: "toast", messageKey, retry, traceId },
    refetch,
  })
  const banner = (messageKey: ProductErrorKey): ProductErrorResult => ({
    decision: { kind: "banner", messageKey, traceId },
    refetch: "none",
  })
  const field = (
    name: ProductErrorField,
    fieldError: ProductFieldError,
    refetch: ProductRefetch = "none"
  ): ProductErrorResult => ({
    decision: {
      kind: "field",
      errors: { [name]: fieldError },
      unmatched: [],
    },
    refetch,
  })
  const fallback = () => toast("server", { retry: true })

  if (error.code === CLIENT_ERROR_CODES.sessionEnded)
    return { decision: { kind: "none" }, refetch: "none" }
  if (error.code === PRODUCT_ERROR_CODES.notFound)
    return { decision: { kind: "gone", traceId }, refetch: "lists" }
  if (error.code === PRODUCT_ERROR_CODES.forbidden)
    return op === "load" ? banner("forbidden") : toast("forbidden")
  if (op === "load") return banner("loadFailed")

  switch (error.code) {
    case CLIENT_ERROR_CODES.network:
    case CLIENT_ERROR_CODES.timeout:
      // Tạo mà không nhận được phản hồi: sản phẩm có thể đã được tạo, không nói là chưa lưu.
      return toast(op === "create" ? "createUncertain" : "connection", {
        retry: true,
      })

    case PRODUCT_ERROR_CODES.validationFailed: {
      const fields = FIELDS[op]
      if (fields) {
        const mapped = mapProductFieldErrors(error.fieldErrors, fields)
        return Object.keys(mapped.errors).length > 0
          ? { decision: { kind: "field", ...mapped }, refetch: "none" }
          : banner("validationFailed")
      }
      return op === "image-order"
        ? toast("orderInvalid", { refetch: "images" })
        : toast("actionInvalid", { refetch: staleData })
    }

    case PRODUCT_ERROR_CODES.nameDuplicated:
      if (isForm) return field("name", { key: "duplicated" })
      if (op === "toggle") return toast("nameDuplicated", { refetch: "lists" })
      return fallback()

    case PRODUCT_ERROR_CODES.skuDuplicated:
      if (isForm) return field("sku", { key: "duplicated" })
      if (op === "toggle") return toast("skuDuplicated", { refetch: "lists" })
      return fallback()

    case PRODUCT_ERROR_CODES.barcodeDuplicated:
      if (isForm) return field("barcode", { key: "duplicated" })
      if (op === "toggle")
        return toast("barcodeDuplicated", { refetch: "lists" })
      return fallback()

    case PRODUCT_ERROR_CODES.categoryNotFound:
      if (isForm)
        return field("categoryId", { key: "categoryNotFound" }, "categories")
      if (op === "toggle")
        return toast("categoryNotFound", { refetch: "lists" })
      return fallback()

    case PRODUCT_ERROR_CODES.inUse:
      // Đã có trong đơn hàng: thử lại không bao giờ được, chỉ còn cách ẩn.
      return op === "delete" ? banner("inUse") : fallback()

    case PRODUCT_ERROR_CODES.versionConflict:
      if (op === "update")
        return { decision: { kind: "conflict", traceId }, refetch: "none" }
      if (op === "toggle")
        return { decision: { kind: "conflict", traceId }, refetch: "lists" }
      return fallback()

    case PRODUCT_ERROR_CODES.stockConflict:
      if (op === "stock")
        return { decision: { kind: "conflict", traceId }, refetch: "none" }
      return fallback()

    case PRODUCT_ERROR_CODES.imageOrderInvalid:
      if (op === "image-order")
        return toast("orderInvalid", { refetch: "images" })
      return fallback()

    case PRODUCT_ERROR_CODES.imageNotFound:
      if (op === "image-delete")
        return toast("imageNotFound", { refetch: "images" })
      return fallback()

    default:
      return fallback()
  }
}

/** Ẩn/hiện gặp 409: so bản mới nhất với ý muốn, không gửi lại (research R5). */
export function toggleConflictOutcome(
  intendedVisible: boolean,
  latest: Pick<AdminProduct, "visible"> | null
): ToggleOutcome {
  if (!latest) return "gone"
  return latest.visible === intendedVisible ? "already-applied" : "changed"
}
