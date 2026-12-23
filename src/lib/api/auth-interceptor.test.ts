import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { createAuthBridge } from "@/lib/api/auth-bridge"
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
