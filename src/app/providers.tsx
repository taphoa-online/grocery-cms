import { lazy, Suspense, useState, type ReactNode } from "react"
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query"

import { authSession as appAuthSession } from "@/app/auth"
import { createQueryClient } from "@/app/query-client"
import type { AuthSession } from "@/features/auth/session/auth-session"
import { AuthSessionProvider } from "@/features/auth/session/auth-session-context"

// Devtools chỉ nạp khi chạy dev (không vào bản build, không hiện trong test).
const showDevtools = import.meta.env.DEV && import.meta.env.MODE !== "test"
const ReactQueryDevtools = showDevtools
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((m) => ({
        default: m.ReactQueryDevtools,
      }))
    )
  : null

export function Providers({
  children,
  client,
  authSession = appAuthSession,
}: {
  children: ReactNode
  /** Test truyền client riêng để mỗi test có cache sạch. */
  client?: QueryClient
  /** Test truyền phiên riêng; mặc định là phiên của app (`src/app/auth.ts`). */
  authSession?: AuthSession
}) {
  const [queryClient] = useState(() => client ?? createQueryClient())

  return (
    <QueryClientProvider client={queryClient}>
      <AuthSessionProvider session={authSession}>
        {children}
      </AuthSessionProvider>
      {ReactQueryDevtools && (
        <Suspense fallback={null}>
          {/* Góc phải: góc trái là khu vực tài khoản của thanh bên. */}
          <ReactQueryDevtools buttonPosition="bottom-right" />
        </Suspense>
      )}
    </QueryClientProvider>
  )
}
