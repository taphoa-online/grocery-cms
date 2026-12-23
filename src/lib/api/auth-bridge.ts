/**
 * Cầu nối giữa tầng gọi API (`src/lib/api`) và phiên đăng nhập (`src/features/auth`): `lib/` không được import
 * `features/`, còn phiên cần `api` để gọi `/refresh` — nên interceptor chỉ biết giao diện này (research R2).
 */

export type RecoverFailureReason = "expired" | "no-session" | "transient"

/** Kết quả một lần gia hạn: có thẻ mới, hoặc lý do thất bại kèm lỗi gốc (lỗi tạm thời trả lại cho request). */
export type RecoverResult =
  | { ok: true; accessToken: string }
  | { ok: false; reason: RecoverFailureReason; error: unknown }

/** Phần phiên đăng nhập mà interceptor cần. */
export type AuthPort = {
  getAccessToken(): string | null
  /** Gia hạn dùng chung (single-flight). */
  recover(): Promise<RecoverResult>
}

export type AuthBridge = AuthPort & {
  /** Gốc nối dây (`src/app/auth.ts`) gắn phiên thật vào. */
  connect(port: AuthPort): void
}

const disconnected: AuthPort = {
  getAccessToken: () => null,
  recover: async () => ({ ok: false, reason: "no-session", error: null }),
}

export function createAuthBridge(): AuthBridge {
  let port = disconnected
  return {
    getAccessToken: () => port.getAccessToken(),
    recover: () => port.recover(),
    connect(next) {
      port = next
    },
  }
}
