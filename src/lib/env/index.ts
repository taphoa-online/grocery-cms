import { readEnv } from "@/lib/env/read-env"
import { t } from "@/locales"

/** Biến môi trường đã kiểm. Đọc một lần khi app khởi động; sai thì app dừng ngay với thông báo rõ tên biến. */
export const env = readEnv(import.meta.env, t.env)

export type { AppEnv } from "@/lib/env/read-env"
