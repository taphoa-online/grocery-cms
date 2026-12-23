import { useContext, useSyncExternalStore } from "react"

import type { AuthState } from "../lib/auth-state"
import type { AuthSession } from "./auth-session"
import { AuthSessionContext } from "./auth-session-context"

/** Phiên đăng nhập hiện tại (để gọi hành động: đăng xuất, thử lại khôi phục…). */
export function useAuthSession(): AuthSession {
  const session = useContext(AuthSessionContext)
  if (!session)
    throw new Error("useAuthSession must be used inside AuthSessionProvider")
  return session
}

/** Trạng thái đăng nhập; render lại khi đổi. */
export function useAuth(): AuthState {
  const session = useAuthSession()
  return useSyncExternalStore(session.subscribe, session.getSnapshot)
}
