import { createContext, type ReactNode } from "react"

import type { AuthSession } from "./auth-session"

export const AuthSessionContext = createContext<AuthSession | null>(null)

/** Đưa phiên đăng nhập xuống cây React. App dùng phiên ở `src/app/auth.ts`; test truyền phiên riêng. */
export function AuthSessionProvider({
  session,
  children,
}: {
  session: AuthSession
  children: ReactNode
}) {
  return (
    <AuthSessionContext.Provider value={session}>
      {children}
    </AuthSessionContext.Provider>
  )
}
