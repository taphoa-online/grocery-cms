import type { OrderListParams } from "../lib/types"

export const orderKeys = {
  all: ["orders"] as const,
  lists: () => [...orderKeys.all, "list"] as const,
  list: (params: OrderListParams) => [...orderKeys.lists(), params] as const,
  detail: (id: number) => [...orderKeys.all, "detail", id] as const,
  /** Số đơn chờ xác nhận trên thanh bên. */
  pendingCount: () => [...orderKeys.all, "pending-count"] as const,
}
