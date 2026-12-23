import { QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it } from "vitest"

import { createQueryClient } from "@/app/query-client"
import { problem } from "@/features/categories/test/render-page"
import { authBridge } from "@/lib/api/client"

import type { AuthState } from "../lib/auth-state"
import { createAuthSession } from "../session/auth-session"
import { AuthSessionProvider } from "../session/auth-session-context"
import { makeAccount, makeSession } from "../test/auth-fixtures"
import { fakeAuthServer } from "../test/fake-auth-server"
import { createAuthApi } from "./auth-api"
import { useMe } from "./use-me"

function setup(initialState: AuthState) {
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { retry: false } })
  const session = createAuthSession({
    authApi: createAuthApi(),
    clock: Date.now,
    initialState,
  })
  authBridge.connect(session)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <AuthSessionProvider session={session}>{children}</AuthSessionProvider>
    </QueryClientProvider>
  )
  return renderHook(() => useMe(), { wrapper })
}

const signedIn: AuthState = { status: "signed-in", session: makeSession() }

describe("useMe", () => {
  it("hiện ngay tài khoản trong phiên, rồi thay bằng kết quả /me", async () => {
    const server = fakeAuthServer({
      signedIn: true,
      account: makeAccount({ displayName: "Ten moi" }),
    })
    const { result } = setup(signedIn)

    expect(result.current.data?.displayName).toBe("Nguyen An")
    await waitFor(() =>
      expect(result.current.data?.displayName).toBe("Ten moi")
    )
    expect(server.state.mes).toBe(1)
  })

  it("/me lỗi → giữ tài khoản đang có", async () => {
    fakeAuthServer({
      signedIn: true,
      onMe: () => problem(500, "INTERNAL_ERROR", "trace-me"),
    })
    const { result } = setup(signedIn)

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data?.displayName).toBe("Nguyen An")
  })

  it("/me trả body sai định dạng → lỗi UNEXPECTED_RESPONSE, giữ tài khoản", async () => {
    fakeAuthServer({
      signedIn: true,
      onMe: () => Response.json({ displayName: "khong co email" }),
    })
    const { result } = setup(signedIn)

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toMatchObject({ code: "UNEXPECTED_RESPONSE" })
    expect(result.current.data?.email).toBe("an@taphoa.vn")
  })

  it("chưa đăng nhập → không gọi /me", async () => {
    const server = fakeAuthServer()
    const { result } = setup({ status: "signed-out", reason: "none" })

    await new Promise((r) => setTimeout(r, 20))
    expect(result.current.data).toBeUndefined()
    expect(server.state.mes).toBe(0)
  })
})
