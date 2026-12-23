import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { toApiQuery } from "../lib/product-list-params"
import type { ListParams } from "../lib/types"
import { productApi } from "./product-api"
import { productKeys } from "./product-keys"

/**
 * Một trang danh sách (research R3). Key theo tham số nên phản hồi của từ khoá cũ không đè từ khoá mới; giữ dữ
 * liệu trang trước trong lúc chờ (`isPlaceholderData`). Giá và tồn đổi hằng ngày nên luôn coi là cũ.
 */
export function useProducts(params: ListParams) {
  return useQuery({
    queryKey: productKeys.list(params),
    queryFn: ({ signal }) =>
      productApi.fetchProducts(toApiQuery(params), signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchOnWindowFocus: true,
  })
}
