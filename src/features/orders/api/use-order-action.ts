import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { ActionRequest, AdminOrder } from "../lib/types"
import { orderApi } from "./order-api"
import { orderKeys } from "./order-keys"

/** Đặt bản mới nhất vào cache chi tiết, làm cũ danh sách và số đơn chờ. */
function useStoreOrder() {
  const queryClient = useQueryClient()
  return (order: AdminOrder) => {
    queryClient.setQueryData(orderKeys.detail(order.id), order)
    void queryClient.invalidateQueries({ queryKey: orderKeys.lists() })
    void queryClient.invalidateQueries({ queryKey: orderKeys.pendingCount() })
  }
}

export function useOrderAction() {
  const store = useStoreOrder()
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: ActionRequest }) =>
      orderApi.act(id, request),
    onSuccess: store,
  })
}

/** Đọc lại đơn ngay bây giờ (sau 409 hoặc mất phản hồi): không dùng cache, không thử lại. */
export function useRereadOrder() {
  const queryClient = useQueryClient()
  const store = useStoreOrder()
  return async (id: number) => {
    const latest = await queryClient.fetchQuery({
      queryKey: orderKeys.detail(id),
      queryFn: ({ signal }) => orderApi.fetchOrder(id, signal),
      staleTime: 0,
      retry: false,
    })
    store(latest)
    return latest
  }
}
