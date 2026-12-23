import { useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { productApi } from "./product-api"
import { productKeys } from "./product-keys"

/**
 * Chi tiết một sản phẩm cho trang sửa (research R7). `isReady` chỉ bật khi lần tải **sau khi mở trang** thành công:
 * dựng form từ bản đang có sẵn (có thể cũ) sẽ gửi `version` cũ và bị báo xung đột oan. Đã bật thì giữ, lỗi tải nền
 * không gỡ form đang nhập. Component dùng hook này phải đặt `key={id}`.
 */
export function useProduct(id: number) {
  const query = useQuery({
    queryKey: productKeys.detail(id),
    queryFn: ({ signal }) => productApi.fetchProduct(id, signal),
    staleTime: 0,
    refetchOnMount: "always",
  })
  const [isReady, setIsReady] = useState(false)
  // `isFetchedAfterMount` bật cả khi tải lỗi nên phải kèm `isSuccess`.
  if (!isReady && query.isFetchedAfterMount && query.isSuccess) setIsReady(true)

  return {
    product: isReady ? query.data : undefined,
    error: query.error,
    isFetching: query.isFetching,
    refetch: query.refetch,
  }
}
