import axios, { type AxiosInstance } from "axios"

import type { AuthBridge } from "@/lib/api/auth-bridge"
import {
  authRequestInterceptor,
  authResponseInterceptor,
} from "@/lib/api/auth-interceptor"
import {
  apiErrorInterceptor,
  randomRequestId,
  requestIdInterceptor,
} from "@/lib/api/interceptors"

export type HttpOptions = {
  baseURL: string
  /** Mili-giây. Quá thời gian → ApiError code TIMEOUT. */
  timeoutMs?: number
  generateRequestId?: () => string | null
  /** Phiên đăng nhập: gắn thẻ truy cập vào request (và gia hạn khi 401). Không có → không gắn. */
  auth?: AuthBridge
}

export const DEFAULT_TIMEOUT_MS = 15_000

/**
 * Tạo instance axios dùng chung. Thứ tự interceptor:
 * - request: X-Request-Id; Authorization khi có `auth`.
 * - response: đổi lỗi thành ApiError. Interceptor xử lý 401/gia hạn phải đăng ký TRƯỚC apiErrorInterceptor
 *   để còn nhìn thấy AxiosError gốc.
 * Header mặc định `X-Requested-With`: backend bắt buộc ở login/refresh/logout (chống giả mạo yêu cầu).
 */
export function createHttp({
  baseURL,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  generateRequestId = randomRequestId,
  auth,
}: HttpOptions): AxiosInstance {
  const instance = axios.create({
    baseURL,
    timeout: timeoutMs,
    // Không cho URL tuyệt đối ghi đè baseURL: tránh vô tình gửi request (và sau này cả token) ra máy chủ khác.
    allowAbsoluteUrls: false,
    headers: {
      Accept: "application/json, application/problem+json",
      "X-Requested-With": "XMLHttpRequest",
    },
    // Mảng gửi dạng ids=1&ids=2 (Spring đọc được), không phải ids[]=1.
    paramsSerializer: { indexes: null },
  })

  instance.interceptors.request.use(requestIdInterceptor(generateRequestId))
  if (auth) instance.interceptors.request.use(authRequestInterceptor(auth))
  // Thứ tự quan trọng: gia hạn khi 401 chạy trước khi lỗi bị đổi thành ApiError.
  if (auth)
    instance.interceptors.response.use(
      undefined,
      authResponseInterceptor(instance, auth)
    )
  instance.interceptors.response.use(undefined, apiErrorInterceptor)

  return instance
}
