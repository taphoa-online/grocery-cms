import axios from "axios"
import { delay, http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { ApiError } from "@/lib/api/api-error"
import { createAuthBridge } from "@/lib/api/auth-bridge"
import { createApi } from "@/lib/api/client"
import { createHttp } from "@/lib/api/http"
import { REQUEST_ID_HEADER } from "@/lib/api/interceptors"
import { API, server } from "@/test/msw-server"

const makeApi = (timeoutMs?: number) =>
  createApi(
    createHttp({ baseURL: API, timeoutMs, generateRequestId: () => "req-1" })
  )

async function catchError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error("Lẽ ra phải lỗi")
}

describe("api client", () => {
  it("200 → trả thẳng dữ liệu", async () => {
    server.use(
      http.get(`${API}/admin/categories`, () =>
        HttpResponse.json([{ id: 1, name: "Đồ uống" }])
      )
    )

    await expect(makeApi().get("/admin/categories")).resolves.toEqual([
      { id: 1, name: "Đồ uống" },
    ])
  })

  it("gửi body JSON, header Accept và X-Request-Id", async () => {
    let seen: {
      body: unknown
      accept: string | null
      id: string | null
    } | null = null
    server.use(
      http.post(`${API}/admin/categories`, async ({ request }) => {
        seen = {
          body: await request.json(),
          accept: request.headers.get("accept"),
          id: request.headers.get(REQUEST_ID_HEADER),
        }
        return HttpResponse.json({ id: 2 }, { status: 201 })
      })
    )

    await makeApi().post("/admin/categories", { name: "Gia vị" })

    expect(seen).toEqual({
      body: { name: "Gia vị" },
      accept: "application/json, application/problem+json",
      id: "req-1",
    })
  })

  it("mảng trong params gửi dạng ids=1&ids=2", async () => {
    let query = ""
    server.use(
      http.get(`${API}/items`, ({ request }) => {
        query = new URL(request.url).search
        return HttpResponse.json([])
      })
    )

    await makeApi().get("/items", { params: { ids: [1, 2], q: "nước mắm" } })

    expect(query).toBe("?ids=1&ids=2&q=n%C6%B0%E1%BB%9Bc+m%E1%BA%AFm")
  })

  it("204 → undefined", async () => {
    server.use(
      http.delete(
        `${API}/admin/categories/1`,
        () => new HttpResponse(null, { status: 204 })
      )
    )

    await expect(
      makeApi().delete("/admin/categories/1")
    ).resolves.toBeUndefined()
  })

  it("409 problem+json → ApiError đúng code và traceId", async () => {
    server.use(
      http.put(`${API}/admin/categories/5`, () =>
        HttpResponse.json(
          {
            title: "Conflict",
            status: 409,
            code: "CATEGORY_VERSION_CONFLICT",
            traceId: "4f1c",
            errors: [],
          },
          {
            status: 409,
            headers: { "Content-Type": "application/problem+json" },
          }
        )
      )
    )

    const error = await catchError(
      makeApi().put("/admin/categories/5", { name: "Bia" })
    )

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 409,
      code: "CATEGORY_VERSION_CONFLICT",
      traceId: "4f1c",
    })
  })

  it("400 có errors[] → fieldErrors", async () => {
    server.use(
      http.post(`${API}/admin/categories`, () =>
        HttpResponse.json(
          {
            code: "VALIDATION_FAILED",
            errors: [
              { field: "name", reason: "NOT_BLANK", message: "Bắt buộc" },
            ],
          },
          { status: 400 }
        )
      )
    )

    const error = await catchError(makeApi().post("/admin/categories", {}))

    expect((error as ApiError).fieldErrors).toEqual([
      { field: "name", reason: "NOT_BLANK", message: "Bắt buộc", params: {} },
    ])
  })

  it("502 trả HTML → UNEXPECTED_RESPONSE, traceId lấy mã client đã gửi", async () => {
    server.use(
      http.get(
        `${API}/admin/categories`,
        () =>
          new HttpResponse("<html>Bad Gateway</html>", {
            status: 502,
            headers: { "Content-Type": "text/html" },
          })
      )
    )

    const error = await catchError(makeApi().get("/admin/categories"))

    expect(error).toMatchObject({
      status: 502,
      code: "UNEXPECTED_RESPONSE",
      traceId: "req-1",
    })
  })

  it("429 có Retry-After → ApiError.retryAfterSeconds", async () => {
    server.use(
      http.post(`${API}/admin/auth/login`, () =>
        HttpResponse.json(
          { code: "AUTH_LOGIN_LOCKED", errors: [], traceId: "t-429" },
          { status: 429, headers: { "Retry-After": "900" } }
        )
      )
    )

    const error = await catchError(makeApi().post("/admin/auth/login", {}))

    expect(error).toMatchObject({
      status: 429,
      code: "AUTH_LOGIN_LOCKED",
      retryAfterSeconds: 900,
    })
  })

  it("mất mạng → NETWORK_ERROR", async () => {
    server.use(http.get(`${API}/admin/categories`, () => HttpResponse.error()))

    const error = await catchError(makeApi().get("/admin/categories"))

    expect(error).toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
      traceId: "req-1",
    })
  })

  it("quá thời gian chờ → TIMEOUT", async () => {
    server.use(
      http.get(`${API}/slow`, async () => {
        await delay(200)
        return HttpResponse.json({})
      })
    )

    const error = await catchError(makeApi(20).get("/slow"))

    expect(error).toMatchObject({ status: 0, code: "TIMEOUT" })
  })

  it("huỷ request → lỗi huỷ của axios, không phải ApiError", async () => {
    server.use(
      http.get(`${API}/slow`, async () => {
        await delay(200)
        return HttpResponse.json({})
      })
    )
    const controller = new AbortController()

    const pending = makeApi().get("/slow", { signal: controller.signal })
    controller.abort()
    const error = await catchError(pending)

    expect(axios.isCancel(error)).toBe(true)
    expect(error).not.toBeInstanceOf(ApiError)
  })

  it("không cho URL tuyệt đối ghi đè baseURL", async () => {
    let url = ""
    server.use(
      http.get(`${API}/*`, ({ request }) => {
        url = request.url
        return HttpResponse.json({})
      })
    )

    await makeApi().get("https://evil.test/steal")

    expect(url.startsWith(`${API}/`)).toBe(true)
  })

  it("timeoutMs riêng của request thay mặc định, chỉ cho request đó", async () => {
    server.use(
      http.get(`${API}/slow`, async () => {
        await delay(80)
        return HttpResponse.json({ ok: true })
      })
    )
    const api = makeApi(20)

    await expect(api.get("/slow", { timeoutMs: 2000 })).resolves.toEqual({
      ok: true,
    })
    expect(await catchError(api.get("/slow"))).toMatchObject({
      code: "TIMEOUT",
    })
  })

  it("FormData: trình duyệt tự đặt boundary; gửi lại nguyên tệp sau khi gia hạn thẻ", async () => {
    const seen: Array<{ type: string | null; hasFile: boolean }> = []
    server.use(
      http.post(`${API}/upload`, async ({ request }) => {
        seen.push({
          type: request.headers.get("content-type"),
          hasFile: (await request.text()).includes('filename="a.jpg"'),
        })
        return seen.length === 1
          ? HttpResponse.json({ code: "AUTH_TOKEN_EXPIRED" }, { status: 401 })
          : HttpResponse.json({ id: 1 }, { status: 201 })
      })
    )
    let token = "old"
    const auth = createAuthBridge()
    auth.connect({
      getAccessToken: () => token,
      recover: async () => {
        token = "new"
        return { ok: true, accessToken: token }
      },
    })
    const form = new FormData()
    form.append("file", new File(["abc"], "a.jpg", { type: "image/jpeg" }))

    await expect(
      createApi(createHttp({ baseURL: API, auth })).post("/upload", form)
    ).resolves.toEqual({ id: 1 })

    expect(seen).toHaveLength(2)
    for (const { type, hasFile } of seen) {
      expect(type).toMatch(/^multipart\/form-data; ?boundary=/)
      expect(hasFile).toBe(true)
    }
  })
})
