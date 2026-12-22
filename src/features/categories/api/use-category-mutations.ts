import { useMutation, useQueryClient } from "@tanstack/react-query"

import { categoryApi } from "./category-api"
import { categoryKeys } from "./category-keys"

/**
 * Thêm danh mục. Thành công → tải lại cây (chờ xong mới coi là xong để dòng mới có sẵn khi khung đóng).
 * Không thử lại (mặc định của app) để không tạo trùng.
 */
export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: categoryApi.createCategory,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}
