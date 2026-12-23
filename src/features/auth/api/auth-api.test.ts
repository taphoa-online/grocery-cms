import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { createApi } from "@/lib/api/client"
import { createHttp } from "@/lib/api/http"
import { API, server } from "@/test/msw-server"

import { createAuthApi } from "./auth-api"

const authApi = createAuthApi(createApi(createHttp({ baseURL: API })))

type Seen = { method: string; path: string; body: unknown }

function record(status = 200, payload: Record<string, unknown> = { ok: true }) {
  const seen: Seen[] = []
  server.use(
    http.all(`${API}/admin/auth/*`, async ({ request }) => {
      const text = await request.text()
      seen.push({
        method: request.method,
        path: new URL(request.url).pathname,
        body: text === "" ? null : JSON.parse(text),
      })
      return status === 204
        ? new HttpResponse(null, { status })
        : HttpResponse.json(payload, { status })
    })
  )
  return seen
}

describe("createAuthApi", () => {
  it("login → POST /admin/auth/login kèm body, trả body thô", async () => {
    const seen = record(200, { accessToken: "t" })

    await expect(
      authApi.login({ email: "a@b.vn", password: " p " })
    ).resolves.toEqual({ accessToken: "t" })
    expect(seen).toEqual([
      {
        method: "POST",
        path: "/api/admin/auth/login",
        body: { email: "a@b.vn", password: " p " },
      },
    ])
  })

  it("refresh → POST /admin/auth/refresh không body", async () => {
    const seen = record()

    await authApi.refresh()

    expect(seen).toEqual([
      { method: "POST", path: "/api/admin/auth/refresh", body: null },
    ])
  })

  it("logout → POST /admin/auth/logout, 204 → undefined", async () => {
    const seen = record(204)

    await expect(authApi.logout()).resolves.toBeUndefined()
    expect(seen[0]).toMatchObject({
      method: "POST",
      path: "/api/admin/auth/logout",
    })
  })

  it("me → GET /admin/auth/me", async () => {
    const seen = record(200, { email: "a@b.vn" })

    await expect(authApi.me()).resolves.toEqual({ email: "a@b.vn" })
    expect(seen[0]).toMatchObject({ method: "GET", path: "/api/admin/auth/me" })
  })

  it("changePassword → PUT /admin/auth/password chỉ hai trường", async () => {
    const seen = record(204)

    await authApi.changePassword({ currentPassword: "a", newPassword: "b" })

    expect(seen).toEqual([
      {
        method: "PUT",
        path: "/api/admin/auth/password",
        body: { currentPassword: "a", newPassword: "b" },
      },
    ])
  })
})
