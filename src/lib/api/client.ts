import type { AxiosInstance, AxiosResponse } from "axios"

import { createAuthBridge } from "@/lib/api/auth-bridge"
import { createHttp } from "@/lib/api/http"
import { env } from "@/lib/env"

export type RequestOptions = {
  params?: Record<string, unknown>
  /** Truyền `signal` từ queryFn của TanStack Query để huỷ request khi không còn cần. */
  signal?: AbortSignal
}

function unwrap<T>(response: AxiosResponse<T>): T {
  // 204 No Content: axios trả chuỗi rỗng, chuẩn hoá thành undefined.
  return (response.status === 204 ? undefined : response.data) as T
}

/** Gọi API trả thẳng dữ liệu có kiểu; lỗi luôn là ApiError (trừ khi request bị huỷ). */
export function createApi(http: AxiosInstance) {
  return {
    get: <T>(url: string, options?: RequestOptions) =>
      http.get<T>(url, options).then(unwrap),
    post: <T>(url: string, body?: unknown, options?: RequestOptions) =>
      http.post<T>(url, body, options).then(unwrap),
    put: <T>(url: string, body?: unknown, options?: RequestOptions) =>
      http.put<T>(url, body, options).then(unwrap),
    delete: <T = void>(url: string, options?: RequestOptions) =>
      http.delete<T>(url, options).then(unwrap),
  }
}

export type Api = ReturnType<typeof createApi>

/** Gốc nối dây (`src/app/auth.ts`) gắn phiên đăng nhập vào đây; mọi request qua `api` tự kèm thẻ truy cập. */
export const authBridge = createAuthBridge()

export const api = createApi(
  createHttp({ baseURL: env.apiBaseUrl, auth: authBridge })
)
