import { useQuery } from "@tanstack/react-query"

import { categoryApi } from "./category-api"
import { categoryKeys } from "./category-keys"

/**
 * Cây danh mục. Ghi đè `refetchOnWindowFocus: true` (mặc định app là false): màn hình danh mục là nơi dễ có
 * dữ liệu cũ nhất khi người khác cùng sửa (research R5).
 */
export function useCategoryTree() {
  return useQuery({
    queryKey: categoryKeys.tree(),
    queryFn: ({ signal }) => categoryApi.fetchCategoryTree(signal),
    refetchOnWindowFocus: true,
  })
}
