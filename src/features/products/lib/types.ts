/*
 * Kiểu dữ liệu của tính năng sản phẩm (specs/003-product-management/data-model.md).
 * Hợp đồng gốc: ../grocery-backend/docs/api/products.md.
 */

// ── 1. Dữ liệu từ API ──────────────────────────────────────────────────────

export type ProductStock = {
  quantity: number
  /** Phiên bản TỒN KHO: chỉ gửi khi chỉnh tồn. */
  version: number
  updatedAt: string
}

export type ProductImage = { id: number; url: string; sortOrder: number }

export type AdminProduct = {
  id: number
  categoryId: number
  categoryName: string
  name: string
  slug: string
  /** Có thể nhiều dòng; `null` khi không có. */
  description: string | null
  unit: string
  brand: string | null
  sku: string
  barcode: string | null
  /** VND, số nguyên. */
  price: number
  /** Trạng thái của chính nó (không tính danh mục). */
  visible: boolean
  /** Phiên bản THÔNG TIN: chỉ gửi khi sửa thông tin. */
  version: number
  stock: ProductStock
  /** Đúng thứ tự hiển thị; phần tử đầu là ảnh đại diện. */
  images: ProductImage[]
  createdAt: string
  updatedAt: string
}

/**
 * Dòng danh sách: API **không trả `description`**. Kiểu này cố ý không gán được vào `AdminProduct`, để không ai
 * dựng body PUT từ dòng danh sách (PUT thiếu mô tả = xoá trắng mô tả).
 */
export type ProductListItem = Omit<AdminProduct, "description">

export type ProductPage = {
  items: ProductListItem[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

// ── 2. Body gửi đi ─────────────────────────────────────────────────────────

type ProductInfoBody = {
  name: string
  categoryId: number
  unit: string
  price: number
  barcode: string | null
  description: string | null
  brand: string | null
  visible: boolean
}

export type CreateProductBody = ProductInfoBody & {
  /** `null` → máy chủ tự sinh. */
  sku: string | null
  stock: number
}

/** PUT gửi đủ trường; không có `stock`. */
export type UpdateProductBody = ProductInfoBody & {
  sku: string
  version: number
}

/** `version` lấy từ `stock.version`, không phải `version` của sản phẩm. */
export type UpdateStockBody = { quantity: number; version: number }

export type ReorderImagesBody = { orderedIds: number[] }

/** Query của GET danh sách (toApiQuery). */
export type ProductListQuery = {
  page: number
  size: number
  q?: string
  categoryId?: number
  visible?: boolean
}

// ── 3. Form ────────────────────────────────────────────────────────────────

/** Mọi ô giữ đúng chữ người dùng gõ; đổi sang số khi kiểm và khi gửi. */
export type ProductFormValues = {
  name: string
  categoryId: number | null
  unit: string
  price: string
  /** Chỉ dùng khi tạo. */
  stock: string
  sku: string
  barcode: string
  brand: string
  description: string
  visible: boolean
}

export type ProductFormMode = "create" | "edit"
export type ProductFormField = keyof ProductFormValues

/** Ô có thể mang lỗi: các ô của form và ô số tồn trong hộp chỉnh tồn. */
export type ProductErrorField = ProductFormField | "quantity"

export type ProductFieldError =
  | { key: "required" }
  | { key: "tooLong"; max: number }
  | { key: "min"; min: number }
  | { key: "max"; max: number }
  | { key: "invalidFormat" }
  | { key: "duplicated" }
  | { key: "categoryNotFound" }
  /** Lý do lạ: dùng câu của máy chủ nếu có. */
  | { key: "server"; message: string | null }

export type ProductFieldErrors = Partial<
  Record<ProductErrorField, ProductFieldError>
>

// ── 4. Danh sách ───────────────────────────────────────────────────────────

export type StatusFilter = "all" | "visible" | "hidden"

export type ListParams = {
  q: string
  categoryId: number | null
  /** Trạng thái bật/tắt của chính sản phẩm, không tính danh mục. */
  status: StatusFilter
  page: number
}

export type ProductVisibility = "visible" | "hidden" | "hidden-by-category"

// ── 5. Quyết định hiển thị lỗi ─────────────────────────────────────────────

/** Tải ảnh lên có hàm riêng (uploadFailure). */
export type ProductOperation =
  | "load"
  | "create"
  | "update"
  | "toggle"
  | "stock"
  | "delete"
  | "image-order"
  | "image-delete"

/** Khoá câu ở `t.products.errors`. */
export type ProductErrorKey =
  | "validationFailed"
  | "actionInvalid"
  | "nameDuplicated"
  | "skuDuplicated"
  | "barcodeDuplicated"
  | "categoryNotFound"
  | "notFound"
  | "inUse"
  | "orderInvalid"
  | "imageNotFound"
  | "connection"
  | "createUncertain"
  | "server"
  | "loadFailed"
  | "forbidden"

export type ProductErrorDecision =
  /** Phiên đã kết thúc: app đang chuyển sang trang đăng nhập. */
  | { kind: "none" }
  | { kind: "field"; errors: ProductFieldErrors; unmatched: string[] }
  | { kind: "banner"; messageKey: ProductErrorKey; traceId: string | null }
  | { kind: "conflict"; traceId: string | null }
  /** Sản phẩm không còn. */
  | { kind: "gone"; traceId: string | null }
  | {
      kind: "toast"
      messageKey: ProductErrorKey
      retry: boolean
      traceId: string | null
    }

/** Dữ liệu cần tải lại kèm theo quyết định. */
export type ProductRefetch = "none" | "lists" | "categories" | "images"

export type ProductErrorResult = {
  decision: ProductErrorDecision
  refetch: ProductRefetch
}

export type ToggleOutcome = "already-applied" | "changed" | "gone"

// ── 6. Hàng đợi tải ảnh ────────────────────────────────────────────────────

/** Vì sao một tệp chưa / không được tải lên. Khoá câu ở `t.products.images.reasons`. */
export type UploadReason =
  | "tooLarge"
  | "empty"
  | "wrongType"
  | "noSlot"
  | "invalidImage"
  | "limitReached"
  | "storeUnavailable"
  | "productGone"
  | "forbidden"
  | "connection"
  | "server"
  | "maybeSaved"
  | "stopped"

export type UploadStatus =
  | "rejected"
  | "queued"
  | "uploading"
  | "saved"
  | "failed"
  | "uncertain"
  | "check"
  | "stopped"

export type UploadItem = {
  key: string
  fileName: string
  status: UploadStatus
  /** 0–1; `null` khi trình duyệt không cho biết. */
  progress: number | null
  reason: UploadReason | null
  traceId: string | null
  canRetry: boolean
}
