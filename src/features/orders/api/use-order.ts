import { useQuery } from "@tanstack/react-query"

import { orderApi } from "./order-api"
import { orderKeys } from "./order-keys"

export function useOrder(id: number) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: ({ signal }) => orderApi.fetchOrder(id, signal),
    staleTime: 0,
    refetchOnWindowFocus: true,
  })
}
