/*
 * Kiểu dữ liệu đơn hàng. Hợp đồng gốc: ../grocery-backend/docs/api/orders.md, mục "Quản trị".
 */
export type OrderStatus =
  "PENDING" | "CONFIRMED" | "SHIPPING" | "COMPLETED" | "CANCELLED"
export type PaymentMethod = "COD" | "BANK_TRANSFER"
export type PaymentStatus = "PENDING" | "SUCCEEDED" | "FAILED" | "REFUNDED"
export type OrderAction =
  "CONFIRM" | "SHIP" | "COMPLETE" | "CANCEL" | "RECEIVE_PAYMENT" | "REFUND"

/** Dòng danh sách: không có `allowedActions` và `version`, muốn thao tác phải mở chi tiết. */
export type OrderListItem = {
  id: number
  code: string
  status: OrderStatus
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  /** Đơn đã huỷ nhưng đang giữ tiền của khách. */
  needsRefund: boolean
  recipientName: string
  phone: string
  grandTotal: number
  /** Hạn chuyển khoản; `null` với COD. */
  paymentDueAt: string | null
  createdAt: string
}

export type OrderPage = {
  items: OrderListItem[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export type OrderItem = {
  productId: number
  name: string
  sku: string
  unit: string
  imageUrl: string | null
  unitPrice: number
  quantity: number
  lineTotal: number
}

export type OrderEvent = {
  event:
    | "PLACED"
    | "CONFIRMED"
    | "PAYMENT_RECEIVED"
    | "SHIPPED"
    | "COMPLETED"
    | "CANCELLED"
    | "REFUNDED"
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  paymentStatus: PaymentStatus
  actor: "CUSTOMER" | "ADMIN" | "SYSTEM"
  adminName: string | null
  /** Lý do huỷ hoặc mã giao dịch, tuỳ `event`. */
  reason: string | null
  at: string
}

export type AdminOrder = {
  id: number
  code: string
  status: OrderStatus
  needsRefund: boolean
  allowedActions: OrderAction[]
  recipientName: string
  phone: string
  addressLine: string
  ward: string
  province: string
  note: string | null
  items: OrderItem[]
  subtotal: number
  discountTotal: number
  shippingFee: number
  grandTotal: number
  payment: {
    method: PaymentMethod
    status: PaymentStatus
    amount: number
    reference: string | null
    dueAt: string | null
    paidAt: string | null
    refundedAt: string | null
  }
  history: OrderEvent[]
  version: number
  createdAt: string
  updatedAt: string
}

// ── Danh sách ──────────────────────────────────────────────────────────────

export type OrderView =
  | "all"
  | "pending"
  | "confirmed"
  | "shipping"
  | "completed"
  | "cancelled"
  | "refund"

export type OrderListParams = {
  /** Có thể là số điện thoại khách: không ghi lên đường dẫn. */
  q: string
  view: OrderView
  /** `YYYY-MM-DD` theo giờ Việt Nam. */
  from: string | null
  to: string | null
  page: number
}

export type OrderListQuery = {
  page: number
  size: number
  q?: string
  status?: OrderStatus
  paymentStatus?: PaymentStatus
  from?: string
  to?: string
}

// ── Thao tác ───────────────────────────────────────────────────────────────

export type ActionField = "reason" | "reference"

export type ActionFieldError =
  | { key: "required" }
  | { key: "tooLong"; max: number }
  | { key: "server"; message: string | null }

export type ActionRequest =
  | {
      target: "status"
      body: { status: OrderStatus; reason: string | null; version: number }
    }
  | {
      target: "payment"
      body: {
        status: PaymentStatus
        reference: string | null
        version: number
      }
    }

export type ActionOutcome = "done" | "possible" | "changed"

// ── Lỗi ────────────────────────────────────────────────────────────────────

/** Khoá câu ở `t.orders.errors`. */
export type OrderErrorKey = "loadFailed" | "forbidden" | "actionInvalid"

export type OrderErrorDecision =
  /** Phiên đã kết thúc: app đang chuyển sang trang đăng nhập. */
  | { kind: "none" }
  | { kind: "gone"; traceId: string | null }
  | { kind: "message"; messageKey: OrderErrorKey; traceId: string | null }
  | { kind: "field"; error: ActionFieldError }
  /** Đơn vừa bị đổi, hoặc không rõ đã ghi chưa: đọc lại đơn rồi mới kết luận. */
  | { kind: "reread"; why: "conflict" | "uncertain"; traceId: string | null }
