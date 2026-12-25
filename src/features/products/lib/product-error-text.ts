import { t } from "@/locales"

import type { ProductErrorKey } from "./types"

/** Khoá lỗi → câu hiển thị. Đang ẩn thì câu "đã có trong đơn hàng" không gợi ý ẩn nữa. */
export function productErrorText(
  key: ProductErrorKey,
  { visible }: { visible: boolean }
): string {
  const texts = t.products.errors
  return key === "inUse" && !visible ? texts.inUseHidden : texts[key]
}
