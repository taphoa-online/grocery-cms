import { describe, expect, it, vi } from "vitest"

import { ApiError } from "@/lib/api/api-error"

import type { AuthApi } from "../api/auth-api"
import type { AuthState } from "../lib/auth-state"
import type { Session } from "../lib/types"
import { createFakeChannelHub } from "../test/fake-channel"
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

const apiError = (status: number, code: string, traceId = "tr") =>
  new ApiError({
    status,
    code,
    title: null,
    detail: null,
    fieldErrors: [],
    traceId,
  })

const tokenBody = (token: string, expiresIn = 300) => ({
  accessToken: token,
  tokenType: "Bearer",
  expiresIn,
  account: { email: "an@taphoa.vn", displayName: "An", role: "ADMIN" },
})

type Timer = { fn: () => void; at: number }

/** Phiên với API giả, đồng hồ và hẹn giờ điều khiển tay. */
function harness(
  options: {
    refresh?: () => Promise<unknown>
    initialState?: AuthState
    lastInteractionAt?: () => number | null
  } = {}
) {
  let now = 0
  const timers: Timer[] = []
  const sleeps: number[] = []
  const waiting = new Set<() => void>()
  const onSessionEnded = vi.fn()
  const authApi = {
    refresh: vi.fn(options.refresh ?? (async () => tokenBody("t-new"))),
    login: vi.fn(async () => tokenBody("t-login")),
    logout: vi.fn(async () => undefined),
  } as unknown as AuthApi & { refresh: ReturnType<typeof vi.fn> }
  const store = createAuthSession({
    authApi,
    clock: () => now,
    onSessionEnded,
    initialState: options.initialState ?? { status: "restoring" },
    sleep: async (ms) => {
      sleeps.push(ms)
    },
    setTimer: (fn, ms) => {
      const timer = { fn, at: now + ms }
      timers.push(timer)
      return timer
    },
    clearTimer: (handle) => {
      const i = timers.indexOf(handle as Timer)
      if (i >= 0) timers.splice(i, 1)
    },
    tracker: {
      lastInteractionAt: options.lastInteractionAt ?? (() => null),
      onNextInteraction: (listener) => {
        waiting.add(listener)
        return () => waiting.delete(listener)
      },
    },
  })
  return {
    store,
    authApi,
    onSessionEnded,
    timers,
    sleeps,
    waiting,
    /** Người dùng gõ phím / bấm: báo cho nơi đang chờ tương tác (mỗi nơi một lần). */
    async interact() {
      const listeners = [...waiting]
      waiting.clear()
      listeners.forEach((listener) => listener())
      await new Promise((r) => setTimeout(r, 0))
    },
    setNow: (value: number) => {
      now = value
    },
    /** Tua tới giờ hẹn kế tiếp và chạy nó. */
    async fireNextTimer() {
      const timer = timers.shift()
      if (!timer) throw new Error("no timer")
      now = timer.at
      timer.fn()
      await Promise.resolve()
      await new Promise((r) => setTimeout(r, 0))
    },
  }
}

describe("createAuthSession — restore()", () => {
  it("200 → signed-in với phiên từ phản hồi", async () => {
    const { store } = harness()

    await store.restore()

    expect(store.getSnapshot()).toMatchObject({
      status: "signed-in",
      session: {
        accessToken: "t-new",
        expiresAt: 300_000,
        lifetimeMs: 300_000,
      },
    })
  })

  it("401 AUTH_REQUIRED → signed-out không thông báo", async () => {
    const { store } = harness({
      refresh: async () => {
        throw apiError(401, "AUTH_REQUIRED")
      },
    })

    await store.restore()

    expect(store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "none",
    })
  })

  it("401 AUTH_SESSION_EXPIRED → signed-out kèm lý do hết phiên", async () => {
    const { store } = harness({
      refresh: async () => {
        throw apiError(401, "AUTH_SESSION_EXPIRED")
      },
    })

    await store.restore()

    expect(store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "session-expired",
    })
  })

  it("lỗi mạng → unreachable kèm traceId; Thử lại thành công → signed-in", async () => {
    let fail = true
    const { store } = harness({
      refresh: async () => {
        if (fail) throw apiError(0, "NETWORK_ERROR", "req-9")
        return tokenBody("t-2")
      },
    })

    await store.restore()
    expect(store.getSnapshot()).toEqual({
      status: "unreachable",
      traceId: "req-9",
    })

    fail = false
    const retry = store.restore()
    expect(store.getSnapshot()).toEqual({ status: "restoring" })
    await retry
    expect(store.getSnapshot().status).toBe("signed-in")
  })

  it("phản hồi sai định dạng → unreachable", async () => {
    const { store } = harness({ refresh: async () => ({ accessToken: "" }) })

    await store.restore()

    expect(store.getSnapshot().status).toBe("unreachable")
  })

  it("gọi restore() hai lần (StrictMode) → một request", async () => {
    const { store, authApi } = harness()

    await Promise.all([store.restore(), store.restore()])
    await store.restore()

    expect(authApi.refresh).toHaveBeenCalledTimes(1)
  })

  it("409 → chờ 300 ms → thử lại → 200", async () => {
    let n = 0
    const { store, sleeps } = harness({
      refresh: async () => {
        n += 1
        if (n === 1) throw apiError(409, "AUTH_REFRESH_RETRY")
        return tokenBody("t-2")
      },
    })

    await store.restore()

    expect(sleeps).toEqual([300])
    expect(store.getSnapshot().status).toBe("signed-in")
  })

  it("409 ba lần → signed-out (không còn phiên)", async () => {
    const { store, authApi, sleeps } = harness({
      refresh: async () => {
        throw apiError(409, "AUTH_REFRESH_RETRY")
      },
    })

    await store.restore()

    expect(authApi.refresh).toHaveBeenCalledTimes(3)
    expect(sleeps).toEqual([300, 300])
    expect(store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "none",
    })
  })
})

describe("createAuthSession — recover()", () => {
  const signedInState = (): AuthState => ({
    status: "signed-in",
    session: session("t-old"),
  })

  it("nhiều lời gọi cùng lúc → một lần /refresh, cùng thẻ mới", async () => {
    const { store, authApi } = harness({ initialState: signedInState() })

    const results = await Promise.all([
      store.recover(),
      store.recover(),
      store.recover(),
    ])

    expect(authApi.refresh).toHaveBeenCalledTimes(1)
    expect(results).toEqual([
      { ok: true, accessToken: "t-new" },
      { ok: true, accessToken: "t-new" },
      { ok: true, accessToken: "t-new" },
    ])
    expect(store.getAccessToken()).toBe("t-new")
  })

  it("hết phiên → chuyển signed-out TRƯỚC khi trả kết quả", async () => {
    const { store, onSessionEnded } = harness({
      initialState: signedInState(),
      refresh: async () => {
        throw apiError(401, "AUTH_SESSION_EXPIRED")
      },
    })

    const result = await store.recover()

    expect(result).toMatchObject({ ok: false, reason: "expired" })
    expect(store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "session-expired",
    })
    expect(onSessionEnded).toHaveBeenCalledTimes(1)
  })

  it("lỗi mạng khi đang dùng → vẫn đăng nhập, trả lỗi gốc", async () => {
    const network = apiError(0, "NETWORK_ERROR")
    const { store } = harness({
      initialState: signedInState(),
      refresh: async () => {
        throw network
      },
    })

    const result = await store.recover()

    expect(result).toEqual({ ok: false, reason: "transient", error: network })
    expect(store.getSnapshot().status).toBe("signed-in")
  })

  it("gia hạn về muộn sau endLocally → không sống lại, trả no-session", async () => {
    let release!: () => void
    const gate = new Promise<void>((r) => {
      release = r
    })
    const { store } = harness({
      initialState: signedInState(),
      refresh: async () => {
        await gate
        return tokenBody("t-late")
      },
    })

    const pending = store.recover()
    store.endLocally("logged-out")
    release()
    const result = await pending

    expect(result).toMatchObject({ ok: false, reason: "no-session" })
    expect(store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "logged-out",
    })
  })
})

describe("createAuthSession — gia hạn chủ động", () => {
  it("có thẻ → hẹn giờ trước hạn min(60 s, tuổi/2)", async () => {
    const { store, timers } = harness()

    await store.restore()

    expect(timers.map((t) => t.at)).toEqual([240_000])
  })

  it("thẻ 30 s → hẹn sau 15 s", async () => {
    const { store, timers } = harness({
      refresh: async () => tokenBody("t", 30),
    })

    await store.restore()

    expect(timers.map((t) => t.at)).toEqual([15_000])
  })

  it("có tương tác trong cửa sổ → gia hạn, hẹn tiếp", async () => {
    let interaction: number | null = null
    const h = harness({ lastInteractionAt: () => interaction })
    await h.store.restore()

    interaction = 200_000
    await h.fireNextTimer()

    expect(h.authApi.refresh).toHaveBeenCalledTimes(2)
    expect(h.timers.map((t) => t.at)).toEqual([240_000 + 240_000])
  })

  it("không tương tác → không gia hạn, không hẹn giờ; chỉ chờ lần tương tác kế tiếp", async () => {
    const h = harness()
    await h.store.restore()

    await h.fireNextTimer()

    expect(h.authApi.refresh).toHaveBeenCalledTimes(1)
    expect(h.timers).toEqual([])
    expect(h.waiting.size).toBe(1)
  })

  it("nghỉ qua giờ kiểm rồi gõ lại → gia hạn ngay một lần, hẹn tiếp (SC-010)", async () => {
    const h = harness()
    await h.store.restore()
    await h.fireNextTimer()

    h.setNow(600_000)
    await h.interact()
    await h.interact()

    expect(h.authApi.refresh).toHaveBeenCalledTimes(2)
    expect(h.timers.map((t) => t.at)).toEqual([600_000 + 240_000])
    expect(h.waiting.size).toBe(0)
  })

  it("gõ lại khi phiên đã hết ở máy chủ → signed-out ngay, không đợi tới lúc lưu", async () => {
    let calls = 0
    const h = harness({
      refresh: async () => {
        if (++calls === 1) return tokenBody("t-1")
        throw apiError(401, "AUTH_SESSION_EXPIRED")
      },
    })
    await h.store.restore()
    await h.fireNextTimer()

    await h.interact()

    expect(h.store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "session-expired",
    })
  })

  it("gia hạn chủ động lỗi mạng → vẫn đăng nhập, thử lại sau 30 giây", async () => {
    let calls = 0
    let now = 0
    const h = harness({
      lastInteractionAt: () => now,
      refresh: async () => {
        if (++calls === 2) throw apiError(0, "NETWORK_ERROR")
        return tokenBody(`t-${calls}`)
      },
    })
    await h.store.restore()

    now = 240_000
    await h.fireNextTimer()
    expect(h.store.getSnapshot().status).toBe("signed-in")
    expect(h.timers.map((t) => t.at)).toEqual([240_000 + 30_000])

    now = 270_000
    await h.fireNextTimer()
    expect(h.store.getAccessToken()).toBe("t-3")
    expect(h.timers.map((t) => t.at)).toEqual([270_000 + 240_000])
  })

  it("có thẻ mới từ đường 401 khi đang chờ tương tác → thôi chờ", async () => {
    const h = harness()
    await h.store.restore()
    await h.fireNextTimer()

    await h.store.recover()

    expect(h.waiting.size).toBe(0)
    expect(h.timers).toHaveLength(1)
  })

  it("12 chu kỳ thẻ liên tiếp có tương tác → 0 lần signed-out (SC-003)", async () => {
    let now = 0
    const h = harness({ lastInteractionAt: () => now - 1_000 })
    const seen = new Set<string>()
    h.store.subscribe(() => seen.add(h.store.getSnapshot().status))
    await h.store.restore()

    for (let i = 0; i < 12; i++) {
      now = h.timers[0].at
      await h.fireNextTimer()
    }

    expect(h.authApi.refresh).toHaveBeenCalledTimes(13)
    expect(seen.has("signed-out")).toBe(false)
    expect(h.store.getSnapshot().status).toBe("signed-in")
  })

  it("kết thúc phiên → huỷ hẹn giờ", async () => {
    const h = harness()
    await h.store.restore()

    h.store.endLocally("logged-out")

    expect(h.timers).toEqual([])
  })

  it("kết thúc phiên khi đang chờ tương tác → thôi chờ", async () => {
    const h = harness()
    await h.store.restore()
    await h.fireNextTimer()

    h.store.endLocally("logged-out")

    expect(h.waiting.size).toBe(0)
  })

  it("bấm Đăng xuất lúc đang gia hạn → chờ gia hạn xong rồi mới gọi /logout, lý do logged-out", async () => {
    const order: string[] = []
    let release = () => {}
    let calls = 0
    const h = harness({
      refresh: async () => {
        if (++calls === 1) return tokenBody("t-1")
        await new Promise<void>((resolve) => {
          release = resolve
        })
        order.push("refresh")
        return tokenBody("t-2")
      },
    })
    vi.mocked(h.authApi.logout).mockImplementation(async () => {
      order.push("logout")
    })
    await h.store.restore()
    await h.fireNextTimer()
    await h.interact()

    const done = h.store.logout()
    release()
    await done

    expect(order).toEqual(["refresh", "logout"])
    expect(h.store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "logged-out",
    })
    expect(h.timers).toEqual([])
  })
})

describe("createAuthSession — đăng xuất và đồng bộ tab", () => {
  function tab(
    hub: ReturnType<typeof createFakeChannelHub>,
    logout: () => Promise<unknown> = async () => undefined
  ) {
    const onSessionEnded = vi.fn()
    const clearTimer = vi.fn()
    const authApi = {
      logout: vi.fn(logout),
    } as unknown as AuthApi & { logout: ReturnType<typeof vi.fn> }
    const store = createAuthSession({
      authApi,
      clock: () => 0,
      onSessionEnded,
      initialState: { status: "signed-in", session: session() },
      channel: hub.channel(),
      setTimer: () => "timer-1",
      clearTimer,
    })
    // Lần signIn để có hẹn giờ thật sự (trạng thái đầu không hẹn).
    store.signIn(session("t2"))
    return { store, authApi, onSessionEnded, clearTimer }
  }

  it("logout → gọi /logout, signed-out lý do logged-out, xoá cache, huỷ hẹn giờ", async () => {
    const hub = createFakeChannelHub()
    const a = tab(hub)

    await a.store.logout()

    expect(a.authApi.logout).toHaveBeenCalledTimes(1)
    expect(a.store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "logged-out",
    })
    expect(a.onSessionEnded).toHaveBeenCalledTimes(1)
    expect(a.clearTimer).toHaveBeenCalled()
  })

  it("/logout lỗi → vẫn signed-out", async () => {
    const hub = createFakeChannelHub()
    const a = tab(hub, async () => {
      throw apiError(0, "NETWORK_ERROR")
    })

    await a.store.logout()

    expect(a.store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "logged-out",
    })
  })

  it("tab A đăng xuất → tab B signed-out ngay, không gọi máy chủ", async () => {
    const hub = createFakeChannelHub()
    const a = tab(hub)
    const b = tab(hub)

    await a.store.logout()

    expect(b.store.getSnapshot()).toEqual({
      status: "signed-out",
      reason: "logged-out",
    })
    expect(b.authApi.logout).not.toHaveBeenCalled()
    expect(b.onSessionEnded).toHaveBeenCalledTimes(1)
  })

  it("tin không hợp lệ trên kênh → bỏ qua", () => {
    const hub = createFakeChannelHub()
    const b = tab(hub)
    const sender = hub.channel()

    sender.post({ type: "login" } as unknown as { type: "logout" })

    expect(b.store.getSnapshot().status).toBe("signed-in")
  })

  it("chưa đăng nhập → logout không gọi máy chủ", async () => {
    const hub = createFakeChannelHub()
    const a = tab(hub)
    a.store.endLocally("none")

    await a.store.logout()

    expect(a.authApi.logout).not.toHaveBeenCalled()
  })
})
