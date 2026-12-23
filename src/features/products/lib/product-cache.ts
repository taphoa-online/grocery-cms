import type { AdminProduct } from "./types"

/**
 * Ghép phản hồi của "lưu thông tin" / "lưu tồn" vào bản đang có trên màn hình. Hai việc này chạy song song được
 * với tải ảnh và với nhau, nên phản hồi về muộn có thể mang số cũ của phần kia: mỗi phần lấy theo `version` của
 * chính nó, còn ảnh giữ theo khu ảnh (khu ảnh tự cập nhật sau từng thao tác).
 */
export function mergeProduct(
  cached: AdminProduct | undefined,
  incoming: AdminProduct
): AdminProduct {
  if (!cached || cached.id !== incoming.id) return incoming
  const info = cached.version > incoming.version ? cached : incoming
  return {
    ...info,
    stock:
      cached.stock.version > incoming.stock.version
        ? cached.stock
        : incoming.stock,
    images: cached.images,
  }
}
