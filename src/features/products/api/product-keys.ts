import type { ListParams } from "../lib/types"

/**
 * Query key của sản phẩm. Lưu xong đặt thẳng `detail` từ phản hồi và chỉ làm cũ `lists()` (research R6), khác các
 * tính năng khác (làm cũ `all`): phản hồi đã là bản mới nhất, tải lại `detail` là thừa.
 */
export const productKeys = {
  all: ["products"] as const,
  lists: () => [...productKeys.all, "list"] as const,
  list: (params: ListParams) => [...productKeys.lists(), params] as const,
  details: () => [...productKeys.all, "detail"] as const,
  detail: (id: number) => [...productKeys.details(), id] as const,
  /** Id sản phẩm vừa lưu ở trang sửa: danh sách đọc một lần để làm nổi bật dòng. */
  lastSaved: () => [...productKeys.all, "last-saved"] as const,
  /** mutationKey của sắp xếp ảnh. */
  reorderImages: (id: number) =>
    [...productKeys.all, "reorder-images", id] as const,
}
