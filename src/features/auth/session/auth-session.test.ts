import { describe, expect, it, vi } from "vitest"

import type { AuthApi } from "../api/auth-api"
import type { Session } from "../lib/types"
import { createAuthSession } from "./auth-session"

const session = (token = "t1"): Session => ({
  accessToken: token,
  account: { email: "an@taphoa.vn", displayName: "An", role: "ADMIN" },
  expiresAt: 300_000,
  lifetimeMs: 300_000,
})

const unusedApi = {} as AuthApi

function make(onSessionEnded = vi.fn()) {
  const store = createAuthSession({
    authApi: unusedApi,
    clock: () => 0,
    onSessionEnded,
    initialState: { status: "signed-out", reason: "none" },
  })
  return { store, onSessionEnded }
}

describe("createAuthSession (lõi)", () => {
  it("signIn → signed-in, getAccessToken trả thẻ", () => {
    const { store } = make()

    store.signIn(session())

    expect(store.getSnapshot()).toEqual({
      status: "signed-in",
      session: session(),
    })
    expect(store.getAccessToken()).toBe("t1")
  })

  it("chưa đăng nhập → getAccessToken null", () => {
    expect(make().store.getAccessToken()).toBeNull()
  })

  it("endLocally → signed-out + onSessionEnded đúng một lần", () => {
    const { store, onSessionEnded } = make()
    store.signIn(session())

    store.endLocally("session-expired")
    store.endLocally("logged-out")

    expect(store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "session-expired",
    })
    expect(onSessionEnded).toHaveBeenCalledTimes(1)
    expect(store.getAccessToken()).toBeNull()
  })

  it("endLocally khi chưa đăng nhập → không gọi onSessionEnded", () => {
    const { store, onSessionEnded } = make()

    store.endLocally("logged-out")

    expect(onSessionEnded).not.toHaveBeenCalled()
  })

  it("subscribe nhận thông báo khi đổi, huỷ thì thôi", () => {
    const { store } = make()
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)

    store.signIn(session())
    expect(listener).toHaveBeenCalledTimes(1)

    unsubscribe()
    store.endLocally("logged-out")
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it("không đổi trạng thái → getSnapshot cùng object, không báo", () => {
    const { store } = make()
    const listener = vi.fn()
    store.subscribe(listener)
    const before = store.getSnapshot()

    store.endLocally("none")

    expect(store.getSnapshot()).toBe(before)
    expect(listener).not.toHaveBeenCalled()
  })
})
