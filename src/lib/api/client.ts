import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios"

import { createAuthBridge } from "@/lib/api/auth-bridge"
import { createHttp } from "@/lib/api/http"
import { env } from "@/lib/env"

export type RequestOptions = {
  params?: Record<string, unknown>
  /** Truyền `signal` từ queryFn của TanStack Query để huỷ request khi không còn cần. */
  signal?: AbortSignal
  /** Thời gian chờ riêng của request (vd. tải ảnh lên); bỏ trống → mặc định của `createHttp`. */
  timeoutMs?: number
  /** Tiến độ gửi body, 0–1; `null` khi trình duyệt không biết tổng dung lượng. */
  onUploadProgress?: (fraction: number | null) => void
}

function toConfig(options: RequestOptions = {}): AxiosRequestConfig {
  const { params, signal, timeoutMs, onUploadProgress } = options
  return {
    params,
    signal,
    // Không truyền khoá `timeout: undefined`: sẽ ghi đè mặc định.
    ...(timeoutMs === undefined ? {} : { timeout: timeoutMs }),
    ...(onUploadProgress && {
      onUploadProgress: ({ loaded, total }) =>
        onUploadProgress(total ? Math.min(loaded / total, 1) : null),
    }),
  }
}

function unwrap<T>(response: AxiosResponse<T>): T {
  // 204 No Content: axios trả chuỗi rỗng, chuẩn hoá thành undefined.
  return (response.status === 204 ? undefined : response.data) as T
}

/** Gọi API trả thẳng dữ liệu có kiểu; lỗi luôn là ApiError (trừ khi request bị huỷ). */
export function createApi(http: AxiosInstance) {
  return {
    get: <T>(url: string, options?: RequestOptions) =>
      http.get<T>(url, toConfig(options)).then(unwrap),
    post: <T>(url: string, body?: unknown, options?: RequestOptions) =>
      http.post<T>(url, body, toConfig(options)).then(unwrap),
    put: <T>(url: string, body?: unknown, options?: RequestOptions) =>
      http.put<T>(url, body, toConfig(options)).then(unwrap),
    delete: <T = void>(url: string, options?: RequestOptions) =>
      http.delete<T>(url, toConfig(options)).then(unwrap),
  }
}

export type Api = ReturnType<typeof createApi>

/** Gốc nối dây (`src/app/auth.ts`) gắn phiên đăng nhập vào đây; mọi request qua `api` tự kèm thẻ truy cập. */
export const authBridge = createAuthBridge()

export const api = createApi(
  createHttp({ baseURL: env.apiBaseUrl, auth: authBridge })
)
