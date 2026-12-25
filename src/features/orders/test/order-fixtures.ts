import type {
  AdminOrder,
  OrderAction,
  OrderListItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "../lib/types"

/** Như OrderFlow.allowedForAdmin của backend: chỉ để dữ liệu giả hợp lệ, CMS không dùng quy tắc này. */
export function allowedActionsOf(
  status: OrderStatus,
  method: PaymentMethod,
  payment: PaymentStatus
): OrderAction[] {
  const transfer = method === "BANK_TRANSFER"
  const rules: Array<[OrderAction, boolean]> = [
    ["CONFIRM", status === "PENDING" && !transfer],
    ["SHIP", status === "CONFIRMED"],
    ["COMPLETE", status === "SHIPPING"],
    ["CANCEL", ["PENDING", "CONFIRMED", "SHIPPING"].includes(status)],
    [
      "RECEIVE_PAYMENT",
      transfer &&
        ((status === "PENDING" && payment === "PENDING") ||
          (status === "CANCELLED" && payment === "FAILED")),
    ],
    ["REFUND", status === "CANCELLED" && payment === "SUCCEEDED"],
  ]
  return rules.filter(([, ok]) => ok).map(([action]) => action)
}

type OrderOverrides = Partial<Omit<AdminOrder, "payment">> & {
  payment?: Partial<AdminOrder["payment"]>
}

/** Đơn COD 260.000đ đang chờ xác nhận. `allowedActions`, `needsRefund` tính theo trạng thái. */
export function makeOrder({
  payment,
  ...over
}: OrderOverrides = {}): AdminOrder {
  const id = over.id ?? 1
  const status = over.status ?? "PENDING"
  const pay: AdminOrder["payment"] = {
    method: "COD",
    status: "PENDING",
    amount: 260000,
    reference: null,
    dueAt: null,
    paidAt: null,
    refundedAt: null,
    ...payment,
  }
  return {
    id,
    code: `DH${String(id).padStart(8, "0")}`,
    status,
    needsRefund: status === "CANCELLED" && pay.status === "SUCCEEDED",
    allowedActions: allowedActionsOf(status, pay.method, pay.status),
    recipientName: `Customer ${id}`,
    phone: "0901234567",
    addressLine: "12 Le Loi",
    ward: "Ben Thanh",
    province: "TP HCM",
    note: null,
    items: [
      {
        productId: 3,
        name: "Coca lon",
        sku: "SP000003",
        unit: "lon",
        imageUrl: null,
        unitPrice: 12000,
        quantity: 20,
        lineTotal: 240000,
      },
    ],
    subtotal: 240000,
    discountTotal: 0,
    shippingFee: 20000,
    grandTotal: 260000,
    payment: pay,
    history: [
      {
        event: "PLACED",
        fromStatus: null,
        toStatus: "PENDING",
        paymentStatus: "PENDING",
        actor: "CUSTOMER",
        adminName: null,
        reason: null,
        at: "2026-12-25T02:30:00Z",
      },
    ],
    version: 0,
    createdAt: "2026-12-25T02:30:00Z",
    updatedAt: "2026-12-25T02:30:00Z",
    ...over,
  }
}

export const toListItem = (o: AdminOrder): OrderListItem => ({
  id: o.id,
  code: o.code,
  status: o.status,
  paymentMethod: o.payment.method,
  paymentStatus: o.payment.status,
  needsRefund: o.needsRefund,
  recipientName: o.recipientName,
  phone: o.phone,
  grandTotal: o.grandTotal,
  paymentDueAt: o.payment.dueAt,
  createdAt: o.createdAt,
})
