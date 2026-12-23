import axios from "axios"
import { http, HttpResponse } from "msw"
import { describe, expect, it, vi } from "vitest"

import { ApiError } from "@/lib/api/api-error"
import { createAuthBridge, type RecoverResult } from "@/lib/api/auth-bridge"
import { createApi } from "@/lib/api/client"
import { createHttp } from "@/lib/api/http"
import { REQUEST_ID_HEADER } from "@/lib/api/interceptors"
import { API, server } from "@/test/msw-server"

function setup(token: string | null) {
  const bridge = createAuthBridge()
  bridge.connect({
    getAccessToken: () => token,
    recover: async () => ({ ok: false, reason: "no-session", error: null }),
  })
  const api = createApi(
    createHttp({ baseURL: API, auth: bridge, generateRequestId: () => "req-1" })
  )
  return api
}

type Seen = {
  authorization: string | null
  requestedWith: string | null
  requestId: string | null
}

function capture(method: "get" | "post", path: string) {
  const seen: Seen[] = []
  server.use(
    http[method](`${API}${path}`, ({ request }) => {
      seen.push({
        authorization: request.headers.get("authorization"),
        requestedWith: request.headers.get("x-requested-with"),
        requestId: request.headers.get(REQUEST_ID_HEADER),
      })
      return HttpResponse.json({})
    })
  )
  return seen
}

describe("auth interceptor (request)", () => {
  it("có thẻ → gắn Authorization Bearer, giữ X-Request-Id", async () => {
    const seen = capture("get", "/admin/categories")

    await setup("token-1").get("/admin/categories")

    expect(seen).toEqual([
      {
        authorization: "Bearer token-1",
        requestedWith: "XMLHttpRequest",
        requestId: "req-1",
      },
    ])
  })

  it("không có thẻ → không gắn Authorization", async () => {
    const seen = capture("get", "/admin/categories")

    await setup(null).get("/admin/categories")

    expect(seen[0].authorization).toBeNull()
    expect(seen[0].requestedWith).toBe("XMLHttpRequest")
  })

  it.each(["/admin/auth/login", "/admin/auth/refresh", "/admin/auth/logout"])(
    "%s → không gắn Authorization nhưng có X-Requested-With",
    async (path) => {
      const seen = capture("post", path)

      await setup("token-1").post(path)

      expect(seen[0]).toEqual({
        authorization: null,
        requestedWith: "XMLHttpRequest",
        requestId: "req-1",
      })
    }
  )

  it("instance không có auth vẫn gửi X-Requested-With", async () => {
    const seen = capture("get", "/items")

    await createApi(createHttp({ baseURL: API })).get("/items")

    expect(seen[0].requestedWith).toBe("XMLHttpRequest")
    expect(seen[0].authorization).toBeNull()
  })
})

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

const problem = (status: number, code: string) =>
  HttpResponse.json(
    { code, errors: [], traceId: `trace-${code}` },
    { status, headers: { "content-type": "application/problem+json" } }
  )

/** Phiên giả: thẻ "old" hết hạn, recover() (gộp lượt) đổi sang "new" hoặc trả kết quả cho trước. */
function fakeSession(result?: RecoverResult) {
  let token = "old"
  let running: Promise<RecoverResult> | null = null
  const port = {
    recoverCalls: 0,
    gate: null as Promise<void> | null,
    getAccessToken: () => token,
    recover(): Promise<RecoverResult> {
      if (running) return running
      port.recoverCalls += 1
      running = (async () => {
        if (port.gate) await port.gate
        running = null
        if (result) return result
        token = "new"
        return { ok: true as const, accessToken: "new" }
      })()
      return running
    },
  }
  const bridge = createAuthBridge()
  bridge.connect(port)
  const api = createApi(
    createHttp({ baseURL: API, auth: bridge, generateRequestId: () => "req-1" })
  )
  return { port, api }
}

describe("auth interceptor (401 → gia hạn → gửi lại)", () => {
  it("10 request cùng 401 → 1 lần gia hạn, cả 10 gửi lại thành công", async () => {
    let hits = 0
    server.use(
      http.get(`${API}/admin/categories/:id`, ({ request, params }) => {
        hits += 1
        return request.headers.get("authorization") === "Bearer new"
          ? HttpResponse.json({ id: Number(params.id) })
          : problem(401, "AUTH_TOKEN_EXPIRED")
      })
    )
    const { port, api } = fakeSession()

    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => api.get(`/admin/categories/${i}`))
    )

    expect(results).toEqual(Array.from({ length: 10 }, (_, i) => ({ id: i })))
    expect(port.recoverCalls).toBe(1)
    expect(hits).toBe(20)
  })

  it("AUTH_REQUIRED cũng gia hạn rồi gửi lại", async () => {
    server.use(
      http.get(`${API}/admin/x`, ({ request }) =>
        request.headers.get("authorization") === "Bearer new"
          ? HttpResponse.json({ ok: true })
          : problem(401, "AUTH_REQUIRED")
      )
    )
    const { api } = fakeSession()

    await expect(api.get("/admin/x")).resolves.toEqual({ ok: true })
  })

  it("gửi lại vẫn 401 → không gia hạn lần hai, lỗi là ApiError", async () => {
    server.use(
      http.get(`${API}/admin/x`, () => problem(401, "AUTH_TOKEN_EXPIRED"))
    )
    const { port, api } = fakeSession()

    const error = await api.get("/admin/x").catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 401, code: "AUTH_TOKEN_EXPIRED" })
    expect(port.recoverCalls).toBe(1)
  })

  it("401 từ /admin/auth/login → không gia hạn", async () => {
    server.use(
      http.post(`${API}/admin/auth/login`, () => problem(401, "AUTH_REQUIRED"))
    )
    const { port, api } = fakeSession()

    const error = await api.post("/admin/auth/login").catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 401, code: "AUTH_REQUIRED" })
    expect(port.recoverCalls).toBe(0)
  })

  it("403 AUTH_FORBIDDEN → không gia hạn", async () => {
    server.use(http.get(`${API}/admin/x`, () => problem(403, "AUTH_FORBIDDEN")))
    const { port, api } = fakeSession()

    const error = await api.get("/admin/x").catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 403, code: "AUTH_FORBIDDEN" })
    expect(port.recoverCalls).toBe(0)
  })

  it.each(["expired", "no-session"] as const)(
    "gia hạn ra %s → ApiError SESSION_ENDED",
    async (reason) => {
      server.use(
        http.get(`${API}/admin/x`, () => problem(401, "AUTH_TOKEN_EXPIRED"))
      )
      const { api } = fakeSession({ ok: false, reason, error: null })

      const error = await api.get("/admin/x").catch((e: unknown) => e)

      expect(error).toBeInstanceOf(ApiError)
      expect(error).toMatchObject({
        status: 401,
        code: "SESSION_ENDED",
        traceId: "req-1",
      })
    }
  )

  it("gia hạn lỗi tạm thời → request nhận đúng lỗi của lần gia hạn", async () => {
    server.use(
      http.get(`${API}/admin/x`, () => problem(401, "AUTH_TOKEN_EXPIRED"))
    )
    const networkError = new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      title: null,
      detail: null,
      fieldErrors: [],
      traceId: "req-refresh",
    })
    const { api } = fakeSession({
      ok: false,
      reason: "transient",
      error: networkError,
    })

    await expect(api.get("/admin/x")).rejects.toBe(networkError)
  })

  it("request bị huỷ khi đang chờ gia hạn → không gửi lại", async () => {
    let hits = 0
    server.use(
      http.get(`${API}/admin/x`, ({ request }) => {
        hits += 1
        return request.headers.get("authorization") === "Bearer new"
          ? HttpResponse.json({ ok: true })
          : problem(401, "AUTH_TOKEN_EXPIRED")
      })
    )
    const { port, api } = fakeSession()
    const gate = deferred<void>()
    port.gate = gate.promise
    const controller = new AbortController()

    const pending = api
      .get("/admin/x", { signal: controller.signal })
      .catch((e: unknown) => e)
    await vi.waitFor(() => expect(port.recoverCalls).toBe(1))
    controller.abort()
    gate.resolve()
    const error = await pending

    expect(axios.isCancel(error)).toBe(true)
    expect(hits).toBe(1)
  })
})
