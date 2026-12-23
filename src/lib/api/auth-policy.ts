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
