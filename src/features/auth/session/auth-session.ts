import type { RecoverResult } from "@/lib/api/auth-bridge"

import type { AuthApi } from "../api/auth-api"
import {
  authReducer,
  type AuthEvent,
  type AuthState,
  type SignedOutReason,
} from "../lib/auth-state"
import type { Session } from "../lib/types"

export type AuthSessionDeps = {
  authApi: AuthApi
  /** Giờ hiện tại (ms). Test truyền đồng hồ giả. */
  clock: () => number
  /** Gọi một lần mỗi khi phiên kết thúc (xoá cache dữ liệu quản trị). */
  onSessionEnded?: () => void
  initialState?: AuthState
}

/**
 * Phiên đăng nhập ngoài React (research R1). Mọi đổi trạng thái đi qua `authReducer`; React đọc bằng
 * `useSyncExternalStore` (`getSnapshot` + `subscribe`), interceptor đọc thẻ bằng `getAccessToken`.
 */
export function createAuthSession({
  onSessionEnded,
  initialState = { status: "signed-out", reason: "none" },
}: AuthSessionDeps) {
  let state = initialState
  const listeners = new Set<() => void>()

  function dispatch(event: AuthEvent) {
    const next = authReducer(state, event)
    if (next === state) return
    const ended = state.status !== "signed-out" && next.status === "signed-out"
    state = next
    if (ended) onSessionEnded?.()
    listeners.forEach((listener) => listener())
  }

  return {
    getSnapshot: (): AuthState => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getAccessToken: (): string | null =>
      state.status === "signed-in" ? state.session.accessToken : null,
    /** Tạm thời (chưa gia hạn thật): có thẻ thì trả thẻ, không thì không còn phiên. */
    async recover(): Promise<RecoverResult> {
      return state.status === "signed-in"
        ? { ok: true, accessToken: state.session.accessToken }
        : { ok: false, reason: "no-session", error: null }
    },
    signIn(session: Session) {
      dispatch({ type: "SIGNED_IN", session })
    },
    /** Kết thúc phiên phía trang (không gọi máy chủ). */
    endLocally(reason: SignedOutReason) {
      dispatch({ type: "SESSION_ENDED", reason })
    },
  }
}

export type AuthSession = ReturnType<typeof createAuthSession>
