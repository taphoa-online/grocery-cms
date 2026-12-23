import type { InternalAxiosRequestConfig } from "axios"

import type { AuthPort } from "@/lib/api/auth-bridge"
import { isAuthCookieEndpoint } from "@/lib/api/auth-policy"

/**
 * Request: gắn `Authorization: Bearer <thẻ>` khi đang có thẻ, trừ login/refresh/logout (dùng cookie).
 * Không log header (có thẻ).
 */
export function authRequestInterceptor(auth: Pick<AuthPort, "getAccessToken">) {
  return (config: InternalAxiosRequestConfig) => {
    if (!isAuthCookieEndpoint(config.url)) {
      const token = auth.getAccessToken()
      if (token) config.headers.set("Authorization", `Bearer ${token}`)
    }
    return config
  }
}
