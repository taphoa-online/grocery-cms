import type { Messages } from "@/locales"

export type AppEnv = {
  /** Gốc API: đường dẫn tương đối ("/api", đi qua proxy Vite khi dev) hoặc URL http(s) tuyệt đối. Không có "/" cuối. */
  apiBaseUrl: string
}

export class EnvError extends Error {
  readonly variable: string

  constructor(variable: string, message: string) {
    super(message)
    this.name = "EnvError"
    this.variable = variable
  }
}

const API_BASE_URL = "VITE_API_BASE_URL"

function isValidBase(value: string): boolean {
  if (value.startsWith("/")) return !value.startsWith("//")
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

/**
 * Đọc và kiểm biến môi trường khi app khởi động (fail fast): thiếu hoặc sai → ném EnvError nêu tên biến.
 * Pure: nhận object biến môi trường và bộ câu lỗi qua tham số.
 */
export function readEnv(
  raw: Readonly<Record<string, unknown>> | null | undefined,
  messages: Messages["env"]
): AppEnv {
  const value = raw?.[API_BASE_URL]
  if (typeof value !== "string" || value.trim() === "") {
    throw new EnvError(API_BASE_URL, messages.missing(API_BASE_URL))
  }

  const trimmed = value.trim()
  if (!isValidBase(trimmed)) {
    throw new EnvError(API_BASE_URL, messages.invalid(API_BASE_URL))
  }

  return { apiBaseUrl: trimmed.replace(/\/+$/, "") || "/" }
}
