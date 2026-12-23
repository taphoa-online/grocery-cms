/** Ba endpoint dùng cookie thẻ làm mới: không gắn thẻ truy cập, không tự gia hạn khi bị từ chối. */
const AUTH_COOKIE_ENDPOINTS = new Set([
  "/admin/auth/login",
  "/admin/auth/refresh",
  "/admin/auth/logout",
])

/** URL tương đối (theo baseURL) là login/refresh/logout? Bỏ query, hash, dấu `/` cuối; thiếu `/` đầu vẫn nhận. */
export function isAuthCookieEndpoint(url: string | undefined): boolean {
  if (!url) return false
  let path = url.split(/[?#]/, 1)[0]
  if (!path.startsWith("/")) path = `/${path}`
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1)
  return AUTH_COOKIE_ENDPOINTS.has(path)
}

/** Mã 401 cho biết thẻ truy cập hết hạn / thiếu: gia hạn rồi gửi lại được. */
const REFRESHABLE_CODES = new Set(["AUTH_TOKEN_EXPIRED", "AUTH_REQUIRED"])

/**
 * Request bị từ chối có nên gia hạn rồi gửi lại không (contracts/auth-api.md "Interceptor"). Không gia hạn khi
 * lỗi đến từ chính login/refresh/logout hoặc từ request đã gửi lại một lần (chặn vòng lặp, FR-017).
 */
export function decideOnUnauthorized(input: {
  status?: number
  code: string | null
  url?: string
  alreadyRetried: boolean
}): "refresh-and-retry" | "pass" {
  if (input.alreadyRetried) return "pass"
  if (input.status !== 401) return "pass"
  if (input.code === null || !REFRESHABLE_CODES.has(input.code)) return "pass"
  if (isAuthCookieEndpoint(input.url)) return "pass"
  return "refresh-and-retry"
}
