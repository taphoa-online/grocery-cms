import type { SignedOutReason } from "./auth-state"

/** Có ký tự điều khiển (xuống dòng, tab…) — dấu hiệu chèn header / lách bộ lọc. */
function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}
const PROBE_ORIGIN = "http://cms.invalid"

/**
 * Chỉ nhận đường dẫn nội bộ của CMS làm nơi quay về sau đăng nhập (chống open redirect). Đường dẫn ra ngoài,
 * thiếu `/` đầu, có ký tự điều khiển, hay trỏ về chính trang đăng nhập → `fallback`.
 */
export function sanitizeReturnTo(
  raw: string | null | undefined,
  opts: { loginPath: string; fallback: string }
): string {
  if (typeof raw !== "string" || raw === "") return opts.fallback
  if (hasControlChar(raw)) return opts.fallback
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\"))
    return opts.fallback
  let url: URL
  try {
    url = new URL(raw, PROBE_ORIGIN)
  } catch {
    return opts.fallback
  }
  if (url.origin !== PROBE_ORIGIN) return opts.fallback
  const path = url.pathname.replace(/\/+$/, "") || "/"
  if (path === opts.loginPath) return opts.fallback
  return raw
}

/**
 * Đường dẫn tới trang đăng nhập khi chưa/không còn đăng nhập. Ghi nhớ trang đang ở (`returnTo`), trừ khi vừa
 * chủ động đăng xuất (Q10), đang ở trang chủ, hoặc đang ở chính trang đăng nhập.
 */
export function buildLoginRedirect(
  location: { pathname: string; search: string; hash: string },
  opts: { loginPath: string; homePath: string; reason: SignedOutReason }
): string {
  if (opts.reason === "logged-out") return opts.loginPath
  const { pathname, search, hash } = location
  if (pathname === opts.loginPath) return opts.loginPath
  if (pathname === opts.homePath && search === "" && hash === "")
    return opts.loginPath
  const current = `${pathname}${search}${hash}`
  return `${opts.loginPath}?returnTo=${encodeURIComponent(current)}`
}
