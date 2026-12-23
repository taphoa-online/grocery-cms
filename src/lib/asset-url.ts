/** Đường dẫn tuyệt đối trong cùng máy chủ: một dấu `/` ở đầu, không `\`, khoảng trắng hay ký tự điều khiển. */
// eslint-disable-next-line no-control-regex
const SAFE_PATH = /^\/(?!\/)[^\\\s\u0000-\u001F]*$/

/**
 * Đường dẫn ảnh API trả (tương đối với gốc của API) → địa chỉ dùng được cho `<img>`. Gốc API tương đối ("/api") →
 * giữ nguyên; gốc là URL đầy đủ → ghép với máy chủ đó. Giá trị lạ (`//host`, `javascript:`…) → `null`.
 */
export function resolveAssetUrl(
  url: string | null | undefined,
  apiBaseUrl: string
): string | null {
  if (!url || !SAFE_PATH.test(url)) return null
  if (!/^https?:\/\//i.test(apiBaseUrl)) return url
  return new URL(url, apiBaseUrl).href
}
