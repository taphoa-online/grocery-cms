import type { ReactNode } from "react"

import { useAuth, useAuthSession } from "../session/use-auth"
import { AppLoadingScreen } from "./app-loading-screen"
import { SessionUnreachable } from "./session-unreachable"

/**
 * Gốc app, bọc router (research R7, Q11): đang khôi phục → chỉ màn hình chờ (kể cả ở `/login`, không nháy
 * trang đăng nhập); không kết nối được → màn hình "Thử lại". Còn lại để router và `RequireAuth` lo.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const session = useAuthSession()

  if (auth.status === "restoring") return <AppLoadingScreen />
  if (auth.status === "unreachable")
    return (
      <SessionUnreachable
        traceId={auth.traceId}
        onRetry={() => void session.restore()}
      />
    )
  return children
}
