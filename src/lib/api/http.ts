import axios, { type AxiosInstance } from "axios"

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
}

export const DEFAULT_TIMEOUT_MS = 15_000

/**
 * Tạo instance axios dùng chung. Thứ tự interceptor:
 * - request: X-Request-Id. Feature xác thực (003) thêm interceptor gắn Authorization ở đây.
 * - response: đổi lỗi thành ApiError. Interceptor xử lý 401/refresh token (003) phải đăng ký TRƯỚC
 *   apiErrorInterceptor để còn nhìn thấy AxiosError gốc.
 */
export function createHttp({
  baseURL,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  generateRequestId = randomRequestId,
}: HttpOptions): AxiosInstance {
  const instance = axios.create({
    baseURL,
    timeout: timeoutMs,
    // Không cho URL tuyệt đối ghi đè baseURL: tránh vô tình gửi request (và sau này cả token) ra máy chủ khác.
    allowAbsoluteUrls: false,
    headers: { Accept: "application/json, application/problem+json" },
    // Mảng gửi dạng ids=1&ids=2 (Spring đọc được), không phải ids[]=1.
    paramsSerializer: { indexes: null },
  })

  instance.interceptors.request.use(requestIdInterceptor(generateRequestId))
  instance.interceptors.response.use(undefined, apiErrorInterceptor)

  return instance
}
