import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { UpdateCategoryBody } from "../lib/types"
import { categoryApi } from "./category-api"
import { categoryKeys } from "./category-keys"

/*
 * Mutation danh mục. Thành công → tải lại cây (chờ xong mới coi là xong để dòng mới/đã sửa có sẵn khi khung
 * đóng). Không thử lại (mặc định của app) để không tạo trùng.
 */

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: categoryApi.createCategory,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}

export function useUpdateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateCategoryBody }) =>
      categoryApi.updateCategory(id, body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}

/** "Tải bản mới nhất" khi xung đột: luôn gọi lại GET chi tiết (staleTime 0), không thử lại (research R6). */
export function useFetchLatestCategory() {
  const queryClient = useQueryClient()
  return (id: number) =>
    queryClient.fetchQuery({
      queryKey: categoryKeys.detail(id),
      queryFn: ({ signal }) => categoryApi.fetchCategory(id, signal),
      staleTime: 0,
      retry: false,
    })
}
