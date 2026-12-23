/*
 * Kiểu dữ liệu của tính năng danh mục (specs/001-category-management/data-model.md mục 1–4).
 * Hợp đồng gốc: ../grocery-backend/docs/api/categories.md.
 */

// ── 1. Dữ liệu từ API ──────────────────────────────────────────────────────

/** Đúng hình dạng AdminCategory của hợp đồng. Thời gian là chuỗi ISO UTC có Z. */
export type AdminCategory = {
  id: number
  parentId: number | null
  name: string
  slug: string
  /** Có thể nhiều dòng; `null` khi không có. */
  description: string | null
  /** Trạng thái của chính nó (không tính cha). */
  visible: boolean
  sortOrder: number
  version: number
  createdAt: string
  updatedAt: string
  /** Danh mục con luôn là `[]`. */
  children: AdminCategory[]
}

/** GET /admin/categories */
export type CategoryTree = AdminCategory[]

export type CreateCategoryBody = {
  name: string
  description: string | null
  parentId: number | null
}

export type UpdateCategoryBody = CreateCategoryBody & {
  visible: boolean
  version: number
}

export type ReorderBody = { parentId: number | null; orderedIds: number[] }

// ── 2. Dữ liệu hiển thị ────────────────────────────────────────────────────

export type DisplayVisibility = "visible" | "hidden" | "hidden-by-parent"

/** Một dòng của bảng (flattenCategoryTree). */
export type CategoryRow = {
  category: AdminCategory
  depth: 0 | 1
  parent: AdminCategory | null
  /** Cấp chứa dòng: `null` = các gốc. */
  levelParentId: number | null
  /** Vị trí trong cấp. */
  index: number
  isFirst: boolean
  /** Dòng con cuối → gân lá bo góc. */
  isLast: boolean
  /** Chỉ có nghĩa ở gốc. */
  childCount: number
  /** Gốc: đang mở? */
  expanded: boolean
  visibility: DisplayVisibility
}

/** Một gốc và các dòng con đang hiện của nó: một vùng kéo của bảng (gốc kéo theo cả con). */
export type RootGroup = { root: CategoryRow; children: CategoryRow[] }

/** Một lần chuyển trong cấp đã sẵn sàng gửi (planLevelMove). */
export type LevelMove = {
  body: ReorderBody
  moved: AdminCategory
  /** Vị trí mới, đếm từ 1. */
  position: number
  direction: "up" | "down"
  /** Cha của cấp; `null` = cấp gốc. */
  levelParent: AdminCategory | null
}

export type TreeSummary = {
  total: number
  hidden: number
  atTotalLimit: boolean
}

export type DisabledReason =
  | "firstInLevel"
  | "lastInLevel"
  | "onlyInLevel"
  | "parentFull"
  | "hasChildren"
  | "totalLimit"
  | "isSelf"

export type ActionState =
  { enabled: true } | { enabled: false; reason: DisabledReason }

export type RowActions = {
  edit: ActionState
  /** `null`: dòng con không có mục này. */
  addChild: ActionState | null
  moveUp: ActionState
  moveDown: ActionState
  /** `next` = trạng thái `visible` sau khi bấm. */
  toggleVisibility: ActionState & { next: boolean }
  remove: ActionState
}

export type ParentOption = {
  id: number
  name: string
  childCount: number
  state: ActionState
}

export type ParentField =
  | { locked: false; options: ParentOption[] }
  | { locked: true; reason: "hasChildren"; childCount: number }

// ── 3. Form ────────────────────────────────────────────────────────────────

export type CategoryFormValues = {
  name: string
  /** `""` khi không có. */
  description: string
  parentId: number | null
  /** Chỉ dùng khi sửa. */
  visible: boolean
}

export type CategoryFormField = "name" | "description" | "parentId" | "visible"

export type FieldErrorKey =
  | "required"
  | "tooLong"
  | "duplicated"
  | "parentNotFound"
  | "invalidParent"
  | "server"

export type FormFieldError = {
  key: FieldErrorKey
  params?: Record<string, unknown>
  /** Chỉ có khi `key: "server"` (lý do lạ): câu `message` của server. */
  serverMessage?: string
}

export type FormFieldErrors = Partial<Record<CategoryFormField, FormFieldError>>

export type FormMode =
  | { kind: "create"; presetParentId: number | null }
  | { kind: "edit"; id: number; version: number; slug: string }

// ── 4. Quyết định hiển thị lỗi ─────────────────────────────────────────────

export type CategoryOperation =
  "load" | "create" | "update" | "toggle" | "reorder" | "delete"

/** Khoá câu ở `t.categories.errors` (research R11). */
export type CategoryErrorKey =
  | "validationFailed"
  | "actionInvalid"
  | "nameDuplicated"
  | "parentNotFound"
  | "invalidParent"
  | "limitReached"
  | "orderInvalid"
  | "orderParentGone"
  | "inUse"
  | "notFound"
  | "connection"
  | "server"
  | "loadFailed"
  | "forbidden"

export type UiErrorDecision =
  /** Không hiện gì: phiên đã kết thúc, app đang chuyển sang trang đăng nhập. */
  | { kind: "none" }
  /** Lỗi gắn ô (+ phần không khớp ô → banner). */
  | { kind: "field"; errors: FormFieldErrors; unmatched: string[] }
  | {
      kind: "banner"
      tone: "danger" | "warning" | "info"
      messageKey: CategoryErrorKey
      params?: Record<string, unknown>
      traceId: string | null
    }
  /** Banner info + "Tải bản mới nhất" (khung sửa) hoặc xử lý mục 3 ui-states (menu dòng). */
  | { kind: "conflict"; traceId: string | null }
  /** Danh mục đã bị xoá. */
  | { kind: "gone"; traceId: string | null }
  | {
      kind: "toast"
      tone: "danger" | "info"
      messageKey: CategoryErrorKey
      retry: boolean
      traceId: string | null
    }

/** Kèm theo mọi quyết định: có cần tải lại cây / trả thứ tự cũ không. */
export type UiErrorResult = {
  decision: UiErrorDecision
  refetchTree: boolean
  rollbackOrder: boolean
}

export type ToggleConflictOutcome = "already-applied" | "changed" | "gone"
