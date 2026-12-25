import { formatNumber, formatVnd } from "@/lib/money"
import { normalizeText, utf16Length } from "@/lib/text"
import { t } from "@/locales"

import { fullAddress } from "./order-display"
import type {
  ActionField,
  ActionFieldError,
  ActionOutcome,
  ActionRequest,
  AdminOrder,
  OrderAction,
  OrderStatus,
  PaymentStatus,
} from "./types"

/** Giới hạn theo hợp đồng API, đếm UTF-16 sau chuẩn hoá. */
export const ACTION_FIELD_MAX: Record<ActionField, number> = {
  reason: 500,
  reference: 100,
}

type Spec = { field: ActionField | null; required: boolean } & (
  | { target: "status"; status: OrderStatus }
  | { target: "payment"; status: PaymentStatus }
)

/** Mỗi thao tác đưa đơn tới đâu. Có làm được không thì chỉ `allowedActions` của máy chủ quyết định. */
const SPECS: Record<OrderAction, Spec> = {
  CANCEL: {
    target: "status",
    status: "CANCELLED",
    field: "reason",
    required: true,
  },
  CONFIRM: {
    target: "status",
    status: "CONFIRMED",
    field: null,
    required: false,
  },
  RECEIVE_PAYMENT: {
    target: "payment",
    status: "SUCCEEDED",
    field: "reference",
    required: false,
  },
  SHIP: { target: "status", status: "SHIPPING", field: null, required: false },
  COMPLETE: {
    target: "status",
    status: "COMPLETED",
    field: null,
    required: false,
  },
  REFUND: {
    target: "payment",
    status: "REFUNDED",
    field: "reference",
    required: false,
  },
}

/** Nút theo thứ tự cố định: "Huỷ đơn" (nút viền) trước, thao tác chính sau. Mã lạ thì bỏ qua. */
export function orderActionButtons(
  allowed: readonly string[]
): Array<{ action: OrderAction; variant: "primary" | "secondary" }> {
  return (Object.keys(SPECS) as OrderAction[])
    .filter((action) => allowed.includes(action))
    .map((action) => ({
      action,
      variant: action === "CANCEL" ? "secondary" : "primary",
    }))
}

export type ActionDialogView = {
  title: string
  lines: string[]
  field: ActionField | null
  required: boolean
}

/** Nội dung hộp xác nhận: những gì sẽ xảy ra, và ô cần nhập nếu có. */
export function actionDialogView(
  action: OrderAction,
  order: Pick<
    AdminOrder,
    | "code"
    | "status"
    | "recipientName"
    | "addressLine"
    | "ward"
    | "province"
    | "grandTotal"
    | "payment"
  >
): ActionDialogView {
  const texts = t.orders.dialog
  const amount = formatVnd(order.payment.amount)
  const isCod = order.payment.method === "COD"
  const lines: Record<OrderAction, string[]> = {
    CONFIRM: [texts.customer(order.recipientName, formatVnd(order.grandTotal))],
    SHIP: [texts.shipTo(order.recipientName, fullAddress(order))],
    COMPLETE: [isCod ? texts.collected(amount) : texts.alreadyPaid],
    CANCEL: [
      texts.stockReturned,
      ...(order.payment.status === "SUCCEEDED"
        ? [texts.refundNeeded(amount)]
        : []),
    ],
    RECEIVE_PAYMENT: [
      texts.checkAmount(amount),
      texts.wrongAmount,
      ...(order.status === "CANCELLED" ? [texts.staysCancelled] : []),
    ],
    REFUND: [texts.refundAmount(amount), texts.recordOnly],
  }
  const { field, required } = SPECS[action]
  return {
    title: t.orders.actions[action].title(order.code),
    lines: [...lines[action], texts.irreversible],
    field,
    required,
  }
}

export function validateActionInput(
  action: OrderAction,
  raw: string
): ActionFieldError | undefined {
  const { field, required } = SPECS[action]
  if (!field) return undefined
  const text = normalizeText(raw)
  if (text === "") return required ? { key: "required" } : undefined
  const max = ACTION_FIELD_MAX[field]
  return utf16Length(text) > max ? { key: "tooLong", max } : undefined
}

export function actionFieldErrorText(
  field: ActionField,
  error: ActionFieldError | undefined
): string | undefined {
  if (!error) return undefined
  const texts = t.orders.fieldErrors
  if (error.key === "required") return texts.required[field]
  if (error.key === "tooLong") return texts.tooLong(formatNumber(error.max))
  return error.message ?? texts.server
}

/** `version` là của bản người dùng đang thấy, để máy chủ báo khi đơn đã khác. */
export function buildActionRequest(
  action: OrderAction,
  raw: string,
  version: number
): ActionRequest {
  const spec = SPECS[action]
  const text = spec.field ? normalizeText(raw) || null : null
  return spec.target === "status"
    ? {
        target: "status",
        body: { status: spec.status, reason: text, version },
      }
    : {
        target: "payment",
        body: { status: spec.status, reference: text, version },
      }
}

/**
 * Sau 409 hoặc mất phản hồi, so bản mới nhất với việc định làm: đã xong, còn làm được, hay đơn đã đi hướng khác.
 */
export function actionOutcome(
  action: OrderAction,
  latest: Pick<AdminOrder, "status" | "payment" | "allowedActions">
): ActionOutcome {
  if (latest.allowedActions.includes(action)) return "possible"
  const spec = SPECS[action]
  const reached =
    spec.target === "status"
      ? latest.status === spec.status
      : latest.payment.status === spec.status
  return reached ? "done" : "changed"
}
