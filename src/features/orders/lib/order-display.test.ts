import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import {
  fullAddress,
  historyEntryView,
  orderStatusView,
  paymentDueView,
  paymentMethodLabel,
  paymentStatusLabel,
} from "./order-display"

const texts = t.orders

describe("orderStatusView", () => {
  it.each([
    ["PENDING", texts.statuses.PENDING, "warning"],
    ["CONFIRMED", texts.statuses.CONFIRMED, "info"],
    ["SHIPPING", texts.statuses.SHIPPING, "info"],
    ["COMPLETED", texts.statuses.COMPLETED, "success"],
    ["CANCELLED", texts.statuses.CANCELLED, "neutral"],
    ["RETURNED", texts.unknown, "neutral"],
    ["toString", texts.unknown, "neutral"],
  ])("%s", (status, label, tone) => {
    expect(orderStatusView(status)).toEqual({ label, tone })
  })
})

describe("paymentStatusLabel, paymentMethodLabel", () => {
  it.each([
    ["PENDING", "COD", texts.collectOnDelivery],
    ["PENDING", "BANK_TRANSFER", texts.paymentStatuses.PENDING],
    ["SUCCEEDED", "COD", texts.paymentStatuses.SUCCEEDED],
    ["FAILED", "COD", texts.paymentStatuses.FAILED],
    ["REFUNDED", "BANK_TRANSFER", texts.paymentStatuses.REFUNDED],
    ["NEW", "COD", texts.unknown],
  ] as const)("%s × %s", (status, method, label) => {
    expect(paymentStatusLabel(status, method)).toBe(label)
  })

  it("cách trả tiền", () => {
    expect(paymentMethodLabel("COD")).toBe(texts.paymentMethods.COD)
    expect(paymentMethodLabel("MOMO")).toBe(texts.unknown)
  })
})

describe("paymentDueView", () => {
  const dueAt = "2026-12-26T08:00:00Z"
  const order = { status: "PENDING", paymentStatus: "PENDING", dueAt }

  it("còn hạn → giờ Việt Nam; đúng giờ hạn → quá hạn", () => {
    expect(paymentDueView(order, new Date("2026-12-26T07:59:59Z"))).toEqual({
      overdue: false,
      label: texts.dueAt("15:00 26/12/2026"),
    })
    expect(paymentDueView(order, new Date(dueAt))).toEqual({
      overdue: true,
      label: texts.overdue,
    })
  })

  it.each([
    { ...order, dueAt: null },
    { ...order, dueAt: "abc" },
    { ...order, status: "CANCELLED" },
    { ...order, paymentStatus: "SUCCEEDED" },
  ])("%j → không hiện", (o) => {
    expect(paymentDueView(o, new Date(dueAt))).toBeNull()
  })
})

describe("historyEntryView", () => {
  const entry = {
    event: "CANCELLED",
    actor: "ADMIN" as const,
    adminName: "Lan",
    reason: "Het hang",
  }

  it.each(Object.entries(texts.history.events))("%s có câu", (event, title) => {
    expect(historyEntryView({ ...entry, event }).title).toBe(title)
  })

  it("người làm", () => {
    const actor = (over: object) =>
      historyEntryView({ ...entry, ...over }).actor
    expect(actor({})).toBe("Lan")
    expect(actor({ adminName: null })).toBe(texts.history.actors.ADMIN)
    expect(actor({ actor: "CUSTOMER", adminName: null })).toBe(
      texts.history.actors.CUSTOMER
    )
    expect(actor({ actor: "SYSTEM", adminName: null })).toBe(
      texts.history.actors.SYSTEM
    )
  })

  it("ghi chú theo loại sự kiện; không có → null; sự kiện lạ vẫn hiện", () => {
    const note = (over: object) => historyEntryView({ ...entry, ...over }).note
    expect(note({})).toBe(`${texts.history.noteLabels.CANCELLED}: Het hang`)
    expect(note({ event: "REFUNDED", reason: "FT1" })).toBe(
      `${texts.history.noteLabels.REFUNDED}: FT1`
    )
    expect(note({ reason: null })).toBeNull()
    expect(historyEntryView({ ...entry, event: "NEW" })).toEqual({
      title: texts.unknown,
      actor: "Lan",
      note: `${texts.history.note}: Het hang`,
    })
  })
})

describe("fullAddress", () => {
  it("nối các phần, bỏ phần rỗng", () => {
    const address = { addressLine: "12 Le Loi", ward: "Ben Thanh" }
    expect(fullAddress({ ...address, province: "HCM" })).toBe(
      "12 Le Loi, Ben Thanh, HCM"
    )
    expect(fullAddress({ ...address, province: "" })).toBe(
      "12 Le Loi, Ben Thanh"
    )
  })
})
