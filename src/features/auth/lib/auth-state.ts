import type { Session } from "./types"

/** Lý do không đăng nhập: không có phiên, phiên hết hạn, vừa chủ động đăng xuất. */
export type SignedOutReason = "none" | "session-expired" | "logged-out"

export type AuthState =
  | { status: "restoring" }
  | { status: "signed-in"; session: Session }
  | { status: "signed-out"; reason: SignedOutReason }
  | { status: "unreachable"; traceId: string | null }

export type AuthEvent =
  /** Nút "Thử lại" ở màn hình không kết nối được. */
  | { type: "RESTORE_STARTED" }
  /** Đăng nhập thành công, hoặc khôi phục thành công. */
  | { type: "SIGNED_IN"; session: Session }
  /** Gia hạn thành công (chủ động hoặc sau 401). */
  | { type: "TOKEN_REFRESHED"; session: Session }
  /** Gia hạn ra hết phiên / không còn phiên; đăng xuất ở tab này hoặc tab khác. */
  | { type: "SESSION_ENDED"; reason: SignedOutReason }
  /** Lỗi mạng / máy chủ lúc mở trang. */
  | { type: "RESTORE_FAILED"; traceId: string | null }

const signedIn = (session: Session): AuthState => ({
  status: "signed-in",
  session,
})

/**
 * Chuyển trạng thái đăng nhập (bảng ở specs 002 data-model §2). Không đổi → trả đúng object cũ để
 * `useSyncExternalStore` không render lại. Đã `signed-out` thì gia hạn về muộn không làm sống lại phiên.
 */
export function authReducer(state: AuthState, event: AuthEvent): AuthState {
  switch (state.status) {
    case "restoring":
      switch (event.type) {
        case "SIGNED_IN":
        case "TOKEN_REFRESHED":
          return signedIn(event.session)
        case "SESSION_ENDED":
          return { status: "signed-out", reason: event.reason }
        case "RESTORE_FAILED":
          return { status: "unreachable", traceId: event.traceId }
        case "RESTORE_STARTED":
          return state
      }
      break
    case "signed-in":
      switch (event.type) {
        case "SIGNED_IN":
        case "TOKEN_REFRESHED":
          return signedIn(event.session)
        case "SESSION_ENDED":
          return { status: "signed-out", reason: event.reason }
        case "RESTORE_FAILED":
        case "RESTORE_STARTED":
          return state
      }
      break
    case "signed-out":
      return event.type === "SIGNED_IN" ? signedIn(event.session) : state
    case "unreachable":
      switch (event.type) {
        case "SIGNED_IN":
        case "TOKEN_REFRESHED":
          return signedIn(event.session)
        case "SESSION_ENDED":
          return { status: "signed-out", reason: event.reason }
        case "RESTORE_FAILED":
          return event.traceId === state.traceId
            ? state
            : { status: "unreachable", traceId: event.traceId }
        case "RESTORE_STARTED":
          return { status: "restoring" }
      }
  }
  return state
}

/** Thông báo trên trang đăng nhập đọc từ `location.state` (`{ notice }`). Giá trị lạ → không thông báo. */
export function loginNotice(
  state: unknown
): "session-expired" | "logged-out" | null {
  if (typeof state !== "object" || state === null) return null
  const notice = (state as { notice?: unknown }).notice
  return notice === "session-expired" || notice === "logged-out" ? notice : null
}
