import { vi } from "./vi"

/** Bộ chữ đang dùng. Khi cần thêm ngôn ngữ, đổi chỗ này sang i18next — component giữ nguyên `t.xxx`. */
export const t = vi

export type Messages = typeof vi
