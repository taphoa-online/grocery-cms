import axios, {
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios"

import { ApiError, CLIENT_ERROR_CODES } from "@/lib/api/api-error"
import type { AuthPort } from "@/lib/api/auth-bridge"
import {
  decideOnUnauthorized,
  isAuthCookieEndpoint,
} from "@/lib/api/auth-policy"
import { REQUEST_ID_HEADER } from "@/lib/api/interceptors"
import { parseProblem } from "@/lib/api/problem"

/** Cờ trên config: request đã được gửi lại một lần sau gia hạn — không gia hạn nữa (FR-017). */
type AuthConfig = InternalAxiosRequestConfig & {
  authRetried?: boolean
  /** Thẻ đã gắn lúc gửi; thẻ hiện tại khác → đã có lần gia hạn khác xong, gửi lại luôn. */
  authToken?: string | null
}

/**
 * Request: gắn `Authorization: Bearer <thẻ>` khi đang có thẻ, trừ login/refresh/logout (dùng cookie).
 * Không log header (có thẻ).
 */
export function authRequestInterceptor(auth: Pick<AuthPort, "getAccessToken">) {
  return (config: InternalAxiosRequestConfig) => {
    const authConfig = config as AuthConfig
    authConfig.authToken = null
    if (!isAuthCookieEndpoint(config.url)) {
      const token = auth.getAccessToken()
      if (token) {
        config.headers.set("Authorization", `Bearer ${token}`)
        authConfig.authToken = token
      }
    }
    return config
  }
}

/**
 * Response lỗi (research R3): 401 thẻ hết hạn / thiếu → gia hạn (dùng chung một lần cho mọi request) rồi gửi lại
 * đúng một lần qua `instance.request` (đi lại đủ interceptor). Hết phiên → `ApiError` mã `SESSION_ENDED` (phiên
 * đã chuyển trạng thái trước đó). Lỗi tạm thời khi gia hạn → trả lỗi của lần gia hạn. Phải đăng ký TRƯỚC
 * apiErrorInterceptor để còn thấy AxiosError gốc; lỗi đã là ApiError thì apiErrorInterceptor để nguyên.
 */
export function authResponseInterceptor(
  instance: AxiosInstance,
  auth: AuthPort
) {
  return async (error: unknown): Promise<unknown> => {
    if (!axios.isAxiosError(error) || !error.config) throw error
    const config = error.config as AuthConfig
    const status = error.response?.status
    const code =
      typeof status === "number" && status > 0
        ? parseProblem(status, error.response?.data).code
        : null
    const decision = decideOnUnauthorized({
      status,
      code,
      url: config.url,
      alreadyRetried: config.authRetried === true,
    })
    if (decision === "pass") throw error

    const current = auth.getAccessToken()
    const refreshedMeanwhile = current !== null && current !== config.authToken
    if (!refreshedMeanwhile) {
      const result = await auth.recover()
      if (!result.ok) {
        if (result.reason === "transient") throw result.error
        const sentId = config.headers.get(REQUEST_ID_HEADER)
        throw new ApiError(
          {
            status: 401,
            code: CLIENT_ERROR_CODES.sessionEnded,
            title: null,
            detail: null,
            fieldErrors: [],
            traceId: typeof sentId === "string" ? sentId : null,
          },
          { cause: error }
        )
      }
    }

    config.authRetried = true
    return instance.request(config)
  }
}
