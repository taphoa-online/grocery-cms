import { api as defaultApi, type Api } from "@/lib/api/client"

import type {
  ActionRequest,
  AdminOrder,
  OrderListQuery,
  OrderPage,
} from "../lib/types"

const BASE = "/admin/orders"

/** Lời gọi API đơn hàng, không có logic. `client` chỉ để test truyền api trỏ vào máy chủ giả. */
export function createOrderApi(client: Api = defaultApi) {
  return {
    fetchOrders: (query: OrderListQuery, signal?: AbortSignal) =>
      client.get<OrderPage>(BASE, { params: query, signal }),
    fetchOrder: (id: number, signal?: AbortSignal) =>
      client.get<AdminOrder>(`${BASE}/${id}`, { signal }),
    fetchPendingCount: (signal?: AbortSignal) =>
      client
        .get<OrderPage>(BASE, {
          params: { status: "PENDING", size: 1 },
          signal,
        })
        .then((page) => page.totalItems),
    act: (id: number, { target, body }: ActionRequest) =>
      client.put<AdminOrder>(`${BASE}/${id}/${target}`, body),
  }
}

export const orderApi = createOrderApi()
