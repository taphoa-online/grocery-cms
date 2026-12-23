import type { AdminAccount, Session } from "./types"

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** Đọc tài khoản từ `GET /me` hoặc `TokenResponse.account`. Thiếu email → null (coi như sai định dạng). */
export function toAdminAccount(value: unknown): AdminAccount | null {
  if (!isRecord(value)) return null
  if (typeof value.email !== "string" || value.email === "") return null
  return {
    email: value.email,
    displayName: typeof value.displayName === "string" ? value.displayName : "",
    role: typeof value.role === "string" ? value.role : "",
  }
}

/**
 * `TokenResponse` (login/refresh) → phiên trong bộ nhớ. `receivedAt` là lúc nhận phản hồi (truyền vào, không
 * tự đọc giờ). Thiếu trường bắt buộc → null; nơi gọi coi là UNEXPECTED_RESPONSE.
 */
export function toSession(body: unknown, receivedAt: number): Session | null {
  if (!isRecord(body)) return null
  const { accessToken, expiresIn } = body
  if (typeof accessToken !== "string" || accessToken === "") return null
  if (
    typeof expiresIn !== "number" ||
    !Number.isFinite(expiresIn) ||
    expiresIn <= 0
  )
    return null
  const account = toAdminAccount(body.account)
  if (account === null) return null
  const lifetimeMs = expiresIn * 1000
  return {
    accessToken,
    account,
    expiresAt: receivedAt + lifetimeMs,
    lifetimeMs,
  }
}

/** Chữ hiển thị tài khoản: tên (đã cắt khoảng trắng), tên rỗng → email; không có tài khoản → "". */
export function accountLabel(account: AdminAccount | null | undefined): string {
  if (!account) return ""
  const name = account.displayName.trim()
  return name === "" ? account.email : name
}
