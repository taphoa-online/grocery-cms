import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import { makeOrder } from "../test/order-fixtures"
import {
  actionDialogView,
  actionFieldErrorText,
  actionOutcome,
  buildActionRequest,
  orderActionButtons,
  validateActionInput,
} from "./order-actions"
import type { OrderAction } from "./types"

const texts = t.orders.dialog
const ALL: OrderAction[] = [
  "CONFIRM",
  "SHIP",
  "COMPLETE",
  "CANCEL",
  "RECEIVE_PAYMENT",
  "REFUND",
]

describe("orderActionButtons", () => {
  it("huỷ đứng trước dạng nút viền; mã lạ bị bỏ; rỗng → không có nút", () => {
    expect(orderActionButtons(["CONFIRM", "PRINT", "CANCEL"])).toEqual([
      { action: "CANCEL", variant: "secondary" },
      { action: "CONFIRM", variant: "primary" },
    ])
    expect(orderActionButtons(["CANCEL"])).toHaveLength(1)
    expect(orderActionButtons([])).toEqual([])
  })
})

describe("actionDialogView", () => {
  const lines = (action: OrderAction, over = {}) =>
    actionDialogView(action, makeOrder(over)).lines
  const paid = { method: "BANK_TRANSFER", status: "SUCCEEDED" } as const

  it.each(ALL)("%s có tiêu đề kèm mã đơn, nhắc không quay lại được", (a) => {
    const view = actionDialogView(a, makeOrder())
    expect(view.title).toContain(makeOrder().code)
    expect(view.lines.at(-1)).toBe(texts.irreversible)
  })

  it("ô nhập: huỷ bắt buộc lý do, nhận / hoàn tiền có mã giao dịch tuỳ chọn", () => {
    const field = (a: OrderAction) => {
      const view = actionDialogView(a, makeOrder())
      return [view.field, view.required]
    }
    expect(field("CANCEL")).toEqual(["reason", true])
    expect(field("RECEIVE_PAYMENT")).toEqual(["reference", false])
    expect(field("REFUND")).toEqual(["reference", false])
    expect(field("CONFIRM")).toEqual([null, false])
  })

  it("hoàn thành: COD ghi đã thu tiền, chuyển khoản thì không", () => {
    expect(lines("COMPLETE")).toContain(texts.collected("260.000đ"))
    expect(lines("COMPLETE", { payment: paid })).toContain(texts.alreadyPaid)
  })

  it("huỷ: đã nhận tiền thì nhắc hoàn", () => {
    expect(lines("CANCEL")).not.toContain(texts.refundNeeded("260.000đ"))
    expect(lines("CANCEL", { payment: paid })).toContain(
      texts.refundNeeded("260.000đ")
    )
  })

  it("nhận tiền của đơn đã huỷ: nói rõ đơn không sống lại", () => {
    expect(lines("RECEIVE_PAYMENT")).not.toContain(texts.staysCancelled)
    expect(lines("RECEIVE_PAYMENT", { status: "CANCELLED" })).toContain(
      texts.staysCancelled
    )
  })
})

describe("validateActionInput", () => {
  it.each<[OrderAction, string, unknown]>([
    ["CANCEL", "", { key: "required" }],
    ["CANCEL", " \n ", { key: "required" }],
    ["CANCEL", "a".repeat(500), undefined],
    ["CANCEL", "a".repeat(501), { key: "tooLong", max: 500 }],
    ["CANCEL", "\u{1F600}".repeat(251), { key: "tooLong", max: 500 }],
    ["RECEIVE_PAYMENT", "", undefined],
    ["RECEIVE_PAYMENT", "a".repeat(100), undefined],
    ["REFUND", "a".repeat(101), { key: "tooLong", max: 100 }],
    ["SHIP", "gi cung duoc", undefined],
  ])("%s", (action, raw, expected) => {
    expect(validateActionInput(action, raw)).toEqual(expected)
  })
})

describe("actionFieldErrorText", () => {
  it("từng loại lỗi", () => {
    const errors = t.orders.fieldErrors
    expect(actionFieldErrorText("reason", undefined)).toBeUndefined()
    expect(actionFieldErrorText("reason", { key: "required" })).toBe(
      errors.required.reason
    )
    expect(actionFieldErrorText("reason", { key: "tooLong", max: 500 })).toBe(
      errors.tooLong("500")
    )
    expect(
      actionFieldErrorText("reason", { key: "server", message: "x" })
    ).toBe("x")
    expect(
      actionFieldErrorText("reason", { key: "server", message: null })
    ).toBe(errors.server)
  })
})

describe("buildActionRequest", () => {
  it.each<[OrderAction, string, string]>([
    ["CONFIRM", "status", "CONFIRMED"],
    ["SHIP", "status", "SHIPPING"],
    ["COMPLETE", "status", "COMPLETED"],
    ["CANCEL", "status", "CANCELLED"],
    ["RECEIVE_PAYMENT", "payment", "SUCCEEDED"],
    ["REFUND", "payment", "REFUNDED"],
  ])("%s → %s %s, version 0 vẫn gửi", (action, target, status) => {
    expect(buildActionRequest(action, "", 0)).toMatchObject({
      target,
      body: { status, version: 0 },
    })
  })

  it("chữ được chuẩn hoá; trống hoặc không có ô → null", () => {
    expect(buildActionRequest("CANCEL", " het \n hang ", 3).body).toEqual({
      status: "CANCELLED",
      reason: "het hang",
      version: 3,
    })
    expect(buildActionRequest("REFUND", "  ", 3).body).toEqual({
      status: "REFUNDED",
      reference: null,
      version: 3,
    })
    expect(buildActionRequest("SHIP", "x", 3).body).toMatchObject({
      reason: null,
    })
  })
})

describe("actionOutcome", () => {
  const cod = makeOrder().payment

  it("còn trong allowedActions → possible", () => {
    expect(actionOutcome("CANCEL", makeOrder({ status: "SHIPPING" }))).toBe(
      "possible"
    )
  })

  it.each<[OrderAction, Parameters<typeof makeOrder>[0]]>([
    ["CONFIRM", { status: "CONFIRMED" }],
    ["SHIP", { status: "SHIPPING" }],
    ["COMPLETE", { status: "COMPLETED", payment: { status: "SUCCEEDED" } }],
    ["CANCEL", { status: "CANCELLED", payment: { status: "FAILED" } }],
    [
      "RECEIVE_PAYMENT",
      {
        status: "CONFIRMED",
        payment: { method: "BANK_TRANSFER", status: "SUCCEEDED" },
      },
    ],
    ["REFUND", { status: "CANCELLED", payment: { status: "REFUNDED" } }],
  ])("%s đã tới đích → done", (action, over) => {
    expect(actionOutcome(action, makeOrder(over))).toBe("done")
  })

  it("người khác huỷ, hoặc đơn đi tiếp hai bước → changed", () => {
    const cancelled = makeOrder({
      status: "CANCELLED",
      payment: { ...cod, status: "FAILED" },
    })
    expect(actionOutcome("CONFIRM", cancelled)).toBe("changed")
    expect(actionOutcome("CONFIRM", makeOrder({ status: "SHIPPING" }))).toBe(
      "changed"
    )
  })
})
