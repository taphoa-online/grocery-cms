import { act, render, screen } from "@testing-library/react"
import { createMemoryRouter, useLocation } from "react-router"
import { RouterProvider } from "react-router/dom"
import { describe, expect, it } from "vitest"

import type { AuthState } from "../lib/auth-state"
import { createAuthApi } from "../api/auth-api"
import { createAuthSession } from "../session/auth-session"
import { AuthSessionProvider } from "../session/auth-session-context"
import { makeSession } from "../test/auth-fixtures"
import { RequireAuth } from "./require-auth"

function LoginProbe() {
  const location = useLocation()
  return (
    <div>
      <p>login-page</p>
      <p data-testid="search">{location.search}</p>
      <p data-testid="notice">
        {String((location.state as { notice?: string } | null)?.notice)}
      </p>
    </div>
  )
}

function setup(initialState: AuthState, path: string) {
  const session = createAuthSession({
    authApi: createAuthApi(),
    clock: Date.now,
    initialState,
  })
  const router = createMemoryRouter(
    [
      { path: "/login", element: <LoginProbe /> },
      {
        element: <RequireAuth />,
        children: [
          { path: "/", element: <p>home-page</p> },
          { path: "/categories", element: <p>categories-page</p> },
          { path: "*", element: <p>not-found-page</p> },
        ],
      },
    ],
    { initialEntries: [path] }
  )
  render(
    <AuthSessionProvider session={session}>
      <RouterProvider router={router} />
    </AuthSessionProvider>
  )
  return { session, router }
}

const signedIn: AuthState = { status: "signed-in", session: makeSession() }

describe("RequireAuth", () => {
  it("đã đăng nhập → hiện trang con", () => {
    setup(signedIn, "/categories")
    expect(screen.getByText("categories-page")).toBeInTheDocument()
  })

  it("chưa đăng nhập vào /categories?q=1 → trang đăng nhập có returnTo, không thấy trang con", () => {
    const { router } = setup(
      { status: "signed-out", reason: "none" },
      "/categories?q=1"
    )
    expect(screen.getByText("login-page")).toBeInTheDocument()
    expect(screen.queryByText("categories-page")).not.toBeInTheDocument()
    expect(screen.getByTestId("search")).toHaveTextContent(
      `?returnTo=${encodeURIComponent("/categories?q=1")}`
    )
    // replace: không để lại mục lịch sử của trang bị chặn.
    expect(router.state.historyAction).toBe("REPLACE")
  })

  it("đường dẫn lạ cũng bị chặn", () => {
    setup({ status: "signed-out", reason: "none" }, "/khong-co")
    expect(screen.getByText("login-page")).toBeInTheDocument()
    expect(screen.queryByText("not-found-page")).not.toBeInTheDocument()
  })

  it("đang ở trang con, phiên hết hạn → trang đăng nhập với notice session-expired và returnTo", () => {
    const { session } = setup(signedIn, "/categories")
    act(() => session.endLocally("session-expired"))

    expect(screen.getByText("login-page")).toBeInTheDocument()
    expect(screen.getByTestId("notice")).toHaveTextContent("session-expired")
    expect(screen.getByTestId("search")).toHaveTextContent("returnTo=")
  })

  it("đăng xuất → trang đăng nhập không kèm returnTo", () => {
    const { session } = setup(signedIn, "/categories")
    act(() => session.endLocally("logged-out"))

    expect(screen.getByTestId("notice")).toHaveTextContent("logged-out")
    expect(screen.getByTestId("search").textContent).toBe("")
  })

  it.each<AuthState>([
    { status: "restoring" },
    { status: "unreachable", traceId: null },
  ])("$status → không hiện trang con, không chuyển trang", (state) => {
    const { router } = setup(state, "/categories")
    expect(screen.queryByText("categories-page")).not.toBeInTheDocument()
    expect(screen.queryByText("login-page")).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/categories")
  })
})
