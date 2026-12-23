import { render } from "@testing-library/react"
import { createMemoryRouter, type RouteObject } from "react-router"
import { RouterProvider } from "react-router/dom"

import { Providers } from "@/app/providers"
import { createQueryClient } from "@/app/query-client"
import { routes as appRoutes } from "@/app/routes"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { authBridge } from "@/lib/api/client"

import { createAuthApi } from "../api/auth-api"
import type { AuthState } from "../lib/auth-state"
import {
  createAuthSession,
  type AuthSessionDeps,
} from "../session/auth-session"
import { makeSession } from "./auth-fixtures"

export type RenderWithAuthOptions = {
  path?: string
  /** Trạng thái đầu; mặc định đã đăng nhập bằng `makeSession()`. */
  initialState?: AuthState
  routes?: RouteObject[]
  sessionDeps?: Partial<AuthSessionDeps>
}

/**
 * Dựng app với router trong bộ nhớ và phiên riêng của test (nối vào `authBridge` để `api` dùng đúng thẻ).
 * Query không thử lại để lỗi hiện ngay.
 */
export function renderWithAuth({
  path = "/",
  initialState = { status: "signed-in", session: makeSession() },
  routes = appRoutes,
  sessionDeps = {},
}: RenderWithAuthOptions = {}) {
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { retry: false } })
  const session = createAuthSession({
    authApi: createAuthApi(),
    clock: Date.now,
    onSessionEnded: () => client.clear(),
    initialState,
    ...sessionDeps,
  })
  authBridge.connect(session)
  const router = createMemoryRouter(routes, { initialEntries: [path] })

  render(
    <Providers client={client} authSession={session}>
      <TooltipProvider delayDuration={0}>
        <RouterProvider router={router} />
        <Toaster />
      </TooltipProvider>
    </Providers>
  )

  return { router, session, client }
}
