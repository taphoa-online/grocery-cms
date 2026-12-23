import { IMAGE_MAX_BYTES, IMAGE_MAX_COUNT } from "./limits"
import type { UploadReason } from "./types"

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const
const IMAGE_EXTENSION = /\.(jpe?g|png|webp)$/i

type FileInfo = { name: string; size: number; type: string }

/** Trình duyệt không nhận ra loại tệp (`type` rỗng) thì xét đuôi; máy chủ vẫn kiểm nội dung thật. */
function isAcceptedType({ name, type }: FileInfo): boolean {
  return type === ""
    ? IMAGE_EXTENSION.test(name)
    : IMAGE_TYPES.some((t) => t === type)
}

/**
 * Kiểm tệp trước khi gửi (FR-028): `null` = nhận, còn lại là lý do loại. Tệp hỏng không chiếm chỗ của tệp sau;
 * quá 8 ảnh thì các tệp chọn sau bị loại.
 */
export function checkImageFiles(
  files: readonly FileInfo[],
  currentCount: number
): Array<UploadReason | null> {
  let slots = IMAGE_MAX_COUNT - currentCount
  return files.map((file) => {
    if (!isAcceptedType(file)) return "wrongType"
    if (file.size <= 0) return "empty"
    if (file.size > IMAGE_MAX_BYTES) return "tooLarge"
    if (slots <= 0) return "noSlot"
    slots -= 1
    return null
  })
}
