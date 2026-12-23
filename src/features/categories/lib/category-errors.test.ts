import { describe, expect, it } from "vitest"

import type { FieldError } from "@/lib/api/api-error"
import type { ApiErrorLike } from "@/lib/api/to-api-error"
import { t } from "@/locales"

import { makeCategory } from "../test/category-fixtures"
import {
  mapCategoryError,
  mapFieldErrors,
  toggleConflictOutcome,
} from "./category-errors"
import type {
  CategoryErrorKey,
  CategoryOperation,
  UiErrorResult,
} from "./types"

const fe = (
  field: string,
  reason: string | null = "REQUIRED",
  extra: Partial<FieldError> = {}
): FieldError => ({ field, reason, message: null, params: {}, ...extra })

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

describe("mapFieldErrors", () => {
  it("name, description, parentId → ô form", () => {
    expect(
      mapFieldErrors([
        fe("name", "REQUIRED"),
        fe("description", "TOO_LONG", { params: { max: 500 } }),
        fe("parentId", "INVALID_TYPE", { message: "must be a number" }),
      ])
    ).toEqual({
      errors: {
        name: { key: "required" },
        description: { key: "tooLong", params: { max: 500 } },
        parentId: { key: "server", serverMessage: "must be a number" },
      },
      unmatched: [],
    })
  })

  it("version, id, orderedIds, trường lạ → unmatched (không trùng lặp)", () => {
    expect(
      mapFieldErrors([
        fe("version"),
        fe("id", "INVALID_TYPE"),
        fe("orderedIds"),
        fe("version"),
        fe("foo"),
      ])
    ).toEqual({ errors: {}, unmatched: ["version", "id", "orderedIds", "foo"] })
  })

  it("visible không có ô lỗi riêng → unmatched", () => {
    expect(mapFieldErrors([fe("visible")]).unmatched).toEqual(["visible"])
  })

  it("trùng trường → lấy lỗi đầu tiên", () => {
    expect(
      mapFieldErrors([fe("name", "TOO_LONG"), fe("name", "REQUIRED")]).errors
    ).toEqual({ name: { key: "tooLong" } })
  })

  it("TOO_LONG thiếu hoặc sai kiểu max → không kèm params", () => {
    expect(
      mapFieldErrors([fe("name", "TOO_LONG", { params: { max: "100" } })])
        .errors.name
    ).toEqual({ key: "tooLong" })
  })

  it("reason null, không có message → server không kèm câu", () => {
    expect(mapFieldErrors([fe("name", null)]).errors.name).toEqual({
      key: "server",
    })
  })

  it("mảng rỗng", () => {
    expect(mapFieldErrors([])).toEqual({ errors: {}, unmatched: [] })
  })
})

type Row = [string, ApiErrorLike, CategoryOperation, UiErrorResult]

const T = "t-1"
const toast = (
  messageKey: string,
  retry: boolean,
  refetchTree = false,
  rollbackOrder = false
): UiErrorResult =>
  ({
    decision: { kind: "toast", tone: "danger", messageKey, retry, traceId: T },
    refetchTree,
    rollbackOrder,
  }) as UiErrorResult
const banner = (
  tone: "danger" | "warning",
  messageKey: string,
  refetchTree = false
): UiErrorResult =>
  ({
    decision: { kind: "banner", tone, messageKey, traceId: T },
    refetchTree,
    rollbackOrder: false,
  }) as UiErrorResult
const field = (name: string, key: string, refetchTree = false): UiErrorResult =>
  ({
    decision: { kind: "field", errors: { [name]: { key } }, unmatched: [] },
    refetchTree,
    rollbackOrder: false,
  }) as UiErrorResult
const conflict = (refetchTree: boolean): UiErrorResult => ({
  decision: { kind: "conflict", traceId: T },
  refetchTree,
  rollbackOrder: false,
})
const gone: UiErrorResult = {
  decision: { kind: "gone", traceId: T },
  refetchTree: true,
  rollbackOrder: false,
}

const validationWithField = err("VALIDATION_FAILED", {
  fieldErrors: [fe("name"), fe("version")],
})
const validationNoField = err("VALIDATION_FAILED", {
  fieldErrors: [fe("orderedIds")],
})
const net = err("NETWORK_ERROR", { status: 0 })
const timeout = err("TIMEOUT", { status: 0 })
const http500 = err("INTERNAL_ERROR", { status: 500 })
const unexpected = err("UNEXPECTED_RESPONSE", { status: 502 })
const unknown = err("UNKNOWN", { status: 0 })
const strange = err("SOMETHING_NEW", { status: 418 })

/** Bảng contracts/ui-states.md mục 1 — mỗi ô một dòng. */
const table: Row[] = [
  // VALIDATION_FAILED có fieldErrors khớp ô
  [
    "VALIDATION khớp ô",
    validationWithField,
    "create",
    {
      decision: {
        kind: "field",
        errors: { name: { key: "required" } },
        unmatched: ["version"],
      },
      refetchTree: false,
      rollbackOrder: false,
    },
  ],
  [
    "VALIDATION khớp ô",
    validationWithField,
    "update",
    {
      decision: {
        kind: "field",
        errors: { name: { key: "required" } },
        unmatched: ["version"],
      },
      refetchTree: false,
      rollbackOrder: false,
    },
  ],
  [
    "VALIDATION khớp ô",
    validationWithField,
    "toggle",
    toast("actionInvalid", false),
  ],
  [
    "VALIDATION khớp ô",
    validationWithField,
    "reorder",
    toast("orderInvalid", false, true, true),
  ],
  // VALIDATION_FAILED không khớp ô nào / không có fieldErrors
  [
    "VALIDATION không khớp",
    validationNoField,
    "create",
    banner("danger", "validationFailed"),
  ],
  [
    "VALIDATION không khớp",
    validationNoField,
    "update",
    banner("danger", "validationFailed"),
  ],
  [
    "VALIDATION rỗng",
    err("VALIDATION_FAILED"),
    "create",
    banner("danger", "validationFailed"),
  ],
  [
    "VALIDATION không khớp",
    validationNoField,
    "toggle",
    toast("actionInvalid", false),
  ],
  [
    "VALIDATION không khớp",
    validationNoField,
    "reorder",
    toast("orderInvalid", false, true, true),
  ],
  [
    "VALIDATION không khớp",
    validationNoField,
    "delete",
    toast("actionInvalid", false),
  ],
  // NAME_DUPLICATED
  [
    "NAME_DUPLICATED",
    err("CATEGORY_NAME_DUPLICATED"),
    "create",
    field("name", "duplicated"),
  ],
  [
    "NAME_DUPLICATED",
    err("CATEGORY_NAME_DUPLICATED"),
    "update",
    field("name", "duplicated"),
  ],
  [
    "NAME_DUPLICATED",
    err("CATEGORY_NAME_DUPLICATED"),
    "toggle",
    toast("nameDuplicated", false, true),
  ],
  // VERSION_CONFLICT
  [
    "VERSION_CONFLICT",
    err("CATEGORY_VERSION_CONFLICT"),
    "update",
    conflict(false),
  ],
  [
    "VERSION_CONFLICT",
    err("CATEGORY_VERSION_CONFLICT"),
    "toggle",
    conflict(true),
  ],
  // IN_USE
  ["IN_USE", err("CATEGORY_IN_USE"), "delete", banner("danger", "inUse", true)],
  // PARENT_NOT_FOUND
  [
    "PARENT_NOT_FOUND",
    err("CATEGORY_PARENT_NOT_FOUND"),
    "create",
    field("parentId", "parentNotFound", true),
  ],
  [
    "PARENT_NOT_FOUND",
    err("CATEGORY_PARENT_NOT_FOUND"),
    "update",
    field("parentId", "parentNotFound", true),
  ],
  [
    "PARENT_NOT_FOUND",
    err("CATEGORY_PARENT_NOT_FOUND"),
    "toggle",
    toast("parentNotFound", false, true),
  ],
  // INVALID_PARENT
  [
    "INVALID_PARENT",
    err("CATEGORY_INVALID_PARENT"),
    "create",
    field("parentId", "invalidParent", true),
  ],
  [
    "INVALID_PARENT",
    err("CATEGORY_INVALID_PARENT"),
    "update",
    field("parentId", "invalidParent", true),
  ],
  [
    "INVALID_PARENT",
    err("CATEGORY_INVALID_PARENT"),
    "toggle",
    toast("invalidParent", false, true),
  ],
  // LIMIT_REACHED
  [
    "LIMIT_REACHED",
    err("CATEGORY_LIMIT_REACHED"),
    "create",
    banner("warning", "limitReached", true),
  ],
  [
    "LIMIT_REACHED",
    err("CATEGORY_LIMIT_REACHED"),
    "update",
    banner("warning", "limitReached", true),
  ],
  [
    "LIMIT_REACHED",
    err("CATEGORY_LIMIT_REACHED"),
    "toggle",
    toast("limitReached", false, true),
  ],
  // ORDER_INVALID
  [
    "ORDER_INVALID",
    err("CATEGORY_ORDER_INVALID"),
    "reorder",
    toast("orderInvalid", false, true, true),
  ],
  // NOT_FOUND
  ["NOT_FOUND", err("CATEGORY_NOT_FOUND"), "update", gone],
  ["NOT_FOUND", err("CATEGORY_NOT_FOUND"), "toggle", gone],
  [
    "NOT_FOUND",
    err("CATEGORY_NOT_FOUND"),
    "reorder",
    toast("orderParentGone", false, true, true),
  ],
  ["NOT_FOUND", err("CATEGORY_NOT_FOUND"), "delete", gone],
  // Mạng, quá giờ
  ["NETWORK_ERROR", net, "create", toast("connection", true)],
  ["NETWORK_ERROR", net, "update", toast("connection", true)],
  ["NETWORK_ERROR", net, "toggle", toast("connection", true)],
  ["NETWORK_ERROR", net, "reorder", toast("connection", true, false, true)],
  ["NETWORK_ERROR", net, "delete", toast("connection", true)],
  ["TIMEOUT", timeout, "update", toast("connection", true)],
  ["TIMEOUT", timeout, "reorder", toast("connection", true, false, true)],
  // 5xx, phản hồi lạ, UNKNOWN, mã lạ
  ["500", http500, "create", toast("server", true)],
  ["500", http500, "update", toast("server", true)],
  ["500", http500, "toggle", toast("server", true)],
  ["500", http500, "reorder", toast("server", true, true, true)],
  ["500", http500, "delete", toast("server", true)],
  ["UNEXPECTED_RESPONSE", unexpected, "update", toast("server", true)],
  ["UNKNOWN", unknown, "delete", toast("server", true)],
  ["mã lạ", strange, "create", toast("server", true)],
  ["mã lạ", strange, "reorder", toast("server", true, true, true)],
  // Ô trống của bảng (không xảy ra theo hợp đồng) → như mã lạ
  [
    "VERSION_CONFLICT khi tạo",
    err("CATEGORY_VERSION_CONFLICT"),
    "create",
    toast("server", true),
  ],
  ["IN_USE khi sửa", err("CATEGORY_IN_USE"), "update", toast("server", true)],
  [
    "ORDER_INVALID khi xoá",
    err("CATEGORY_ORDER_INVALID"),
    "delete",
    toast("server", true),
  ],
  [
    "NOT_FOUND khi tạo",
    err("CATEGORY_NOT_FOUND"),
    "create",
    toast("server", true),
  ],
  [
    "NAME_DUPLICATED khi sắp xếp",
    err("CATEGORY_NAME_DUPLICATED"),
    "reorder",
    toast("server", true, true, true),
  ],
]

describe("mapCategoryError", () => {
  it.each(table)("%s × %#", (_label, error, op, expected) => {
    expect(mapCategoryError(error, op)).toEqual(expected)
  })

  it.each([net, http500, err("CATEGORY_NOT_FOUND"), strange])(
    "thao tác load → khối lỗi tải, không tải lại cây (%#)",
    (error) => {
      expect(mapCategoryError(error, "load")).toEqual(
        banner("danger", "loadFailed")
      )
    }
  )

  it("mọi khoá câu đều có chữ trong t.categories.errors", () => {
    const keys: Record<CategoryErrorKey, true> = {
      validationFailed: true,
      actionInvalid: true,
      nameDuplicated: true,
      parentNotFound: true,
      invalidParent: true,
      limitReached: true,
      orderInvalid: true,
      orderParentGone: true,
      inUse: true,
      notFound: true,
      connection: true,
      server: true,
      loadFailed: true,
      forbidden: true,
    }
    for (const key of Object.keys(keys) as CategoryErrorKey[]) {
      expect(t.categories.errors[key]).toBeTruthy()
    }
  })

  it("traceId null giữ là null", () => {
    const r = mapCategoryError(
      err("CATEGORY_IN_USE", { traceId: null }),
      "delete"
    )
    expect(r.decision).toMatchObject({ kind: "banner", traceId: null })
  })

  it("không đọc detail: cùng code, detail khác → cùng kết quả", () => {
    const a = { ...err("CATEGORY_LIMIT_REACHED"), detail: "max 500" }
    const b = { ...err("CATEGORY_LIMIT_REACHED"), detail: "max 50" }
    expect(mapCategoryError(a, "create")).toEqual(mapCategoryError(b, "create"))
  })
})

describe("toggleConflictOutcome", () => {
  it.each([
    [false, makeCategory({ id: 1, visible: false }), "already-applied"],
    [true, makeCategory({ id: 1, visible: true }), "already-applied"],
    [false, makeCategory({ id: 1, visible: true }), "changed"],
    [true, makeCategory({ id: 1, visible: false }), "changed"],
    [false, null, "gone"],
    [true, null, "gone"],
  ] as const)("ý muốn %s, bản mới %j → %s", (intended, latest, expected) => {
    expect(toggleConflictOutcome(intended, latest)).toBe(expected)
  })
})

describe("mapCategoryError — phiên đăng nhập và lỗi dùng chung (specs 002)", () => {
  const ops: CategoryOperation[] = [
    "load",
    "create",
    "update",
    "toggle",
    "reorder",
    "delete",
  ]
  const none: UiErrorResult = {
    decision: { kind: "none" },
    refetchTree: false,
    rollbackOrder: false,
  }

  it.each(ops)(
    "SESSION_ENDED ở %s → không hiện gì, không tải lại, không trả thứ tự",
    (op) => {
      expect(
        mapCategoryError(err("SESSION_ENDED", { status: 401 }), op)
      ).toEqual(none)
    }
  )

  const forbidden = err("AUTH_FORBIDDEN", { status: 403 })

  it.each(["create", "update", "toggle", "delete"] as const)(
    "AUTH_FORBIDDEN ở %s → toast câu không đủ quyền, không Thử lại",
    (op) => {
      expect(mapCategoryError(forbidden, op)).toEqual({
        decision: {
          kind: "toast",
          tone: "danger",
          messageKey: "forbidden",
          retry: false,
          traceId: "t-1",
        },
        refetchTree: false,
        rollbackOrder: false,
      })
    }
  )

  it("AUTH_FORBIDDEN khi sắp xếp → toast không đủ quyền + trả thứ tự cũ", () => {
    expect(mapCategoryError(forbidden, "reorder")).toMatchObject({
      decision: { kind: "toast", messageKey: "forbidden", retry: false },
      rollbackOrder: true,
    })
  })

  it("AUTH_FORBIDDEN khi tải cây → banner danger câu không đủ quyền", () => {
    expect(mapCategoryError(forbidden, "load")).toEqual(
      banner("danger", "forbidden")
    )
  })

  it("câu không đủ quyền của Danh mục trùng câu chung theo code", () => {
    expect(t.categories.errors.forbidden).toBe(t.errors.byCode.AUTH_FORBIDDEN)
  })

  it("mất mạng, 5xx, mã lạ giữ câu đã duyệt (connection / server)", () => {
    expect(mapCategoryError(net, "create").decision).toMatchObject({
      messageKey: "connection",
      retry: true,
    })
    expect(mapCategoryError(http500, "update").decision).toMatchObject({
      messageKey: "server",
      retry: true,
    })
    expect(mapCategoryError(strange, "delete").decision).toMatchObject({
      messageKey: "server",
      retry: true,
    })
  })
})
