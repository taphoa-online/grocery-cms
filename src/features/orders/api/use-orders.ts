import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { toOrderApiQuery } from "../lib/order-list-params"
import type { OrderListParams } from "../lib/types"
import { orderApi } from "./order-api"
import { orderKeys } from "./order-keys"

/** Một trang danh sách. Đơn đổi liên tục nên luôn coi là cũ; giữ trang trước trong lúc chờ trang mới. */
export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: orderKeys.list(params),
    queryFn: ({ signal }) =>
      orderApi.fetchOrders(toOrderApiQuery(params), signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchOnWindowFocus: true,
  })
}
