import { QueryClient } from "@tanstack/react-query"

import { shouldRetry } from "@/lib/api/retry"

/** Dữ liệu coi là mới trong 30 giây: chuyển trang qua lại không gọi lại API. */
export const STALE_TIME_MS = 30_000

/**
 * QueryClient dùng chung.
 * - Không tự tải lại khi quay lại tab: CMS ít người sửa cùng lúc, xung đột đã có 409 bắt.
 * - Query chỉ thử lại lỗi tạm thời (shouldRetry). Mutation không thử lại (mặc định) để không tạo trùng.
 * Quy ước query key: mỗi feature có một factory, vd. categoryKeys.all / categoryKeys.tree();
 * sau mỗi mutation thành công thì invalidateQueries({ queryKey: categoryKeys.all }).
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        refetchOnWindowFocus: false,
        retry: shouldRetry,
      },
      mutations: {
        retry: false,
      },
    },
  })
}
