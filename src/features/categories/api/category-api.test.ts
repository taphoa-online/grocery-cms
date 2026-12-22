import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { createApi } from "@/lib/api/client"
import { createHttp } from "@/lib/api/http"
import { API, server } from "@/test/msw-server"

import { categoryKeys } from "./category-keys"
import { createCategoryApi } from "./category-api"

const categoryApi = createCategoryApi(
  createApi(createHttp({ baseURL: API, generateRequestId: () => "req-1" }))
)

const node = {
  id: 7,
  parentId: null,
  name: "Đồ uống",
  slug: "do-uong",
  description: null,
  visible: true,
  sortOrder: 0,
  version: 2,
  createdAt: "2026-12-01T02:00:00Z",
  updatedAt: "2026-12-01T02:00:00Z",
  children: [],
}

type Seen = { method: string; path: string; body: unknown }

/** Ghi lại request mà máy chủ giả nhận được. */
function capture(
  method: "get" | "post" | "put" | "delete",
  path: string,
  reply: () => Response
) {
  const seen: Seen[] = []
  server.use(
    http[method](`${API}${path}`, async ({ request }) => {
      const text = await request.text()
      seen.push({
        method: request.method,
        path: new URL(request.url).pathname,
        body: text ? JSON.parse(text) : undefined,
      })
      return reply()
    })
  )
  return seen
}

describe("categoryApi", () => {
  it("fetchCategoryTree: GET /admin/categories, trả cây", async () => {
    const seen = capture("get", "/admin/categories", () =>
      HttpResponse.json([node])
    )
    await expect(categoryApi.fetchCategoryTree()).resolves.toEqual([node])
    expect(seen).toEqual([
      { method: "GET", path: "/api/admin/categories", body: undefined },
    ])
  })

  it("fetchCategoryTree: huỷ được bằng signal", async () => {
    capture("get", "/admin/categories", () => HttpResponse.json([]))
    const controller = new AbortController()
    controller.abort()
    await expect(
      categoryApi.fetchCategoryTree(controller.signal)
    ).rejects.toBeDefined()
  })

  it("fetchCategory: GET /admin/categories/{id}", async () => {
    const seen = capture("get", "/admin/categories/7", () =>
      HttpResponse.json(node)
    )
    await expect(categoryApi.fetchCategory(7)).resolves.toEqual(node)
    expect(seen[0].path).toBe("/api/admin/categories/7")
  })

  it("createCategory: POST đúng body", async () => {
    const body = { name: "Bia", description: null, parentId: 7 }
    const seen = capture("post", "/admin/categories", () =>
      HttpResponse.json({ ...node, id: 8, ...body }, { status: 201 })
    )
    await expect(categoryApi.createCategory(body)).resolves.toMatchObject({
      id: 8,
    })
    expect(seen).toEqual([
      { method: "POST", path: "/api/admin/categories", body },
    ])
  })

  it("updateCategory: PUT /{id} kèm visible và version", async () => {
    const body = {
      name: "Bia",
      description: "Lon\nChai",
      parentId: 7,
      visible: false,
      version: 3,
    }
    const seen = capture("put", "/admin/categories/8", () =>
      HttpResponse.json({ ...node, id: 8, ...body, version: 4 })
    )
    await expect(categoryApi.updateCategory(8, body)).resolves.toMatchObject({
      version: 4,
    })
    expect(seen).toEqual([
      { method: "PUT", path: "/api/admin/categories/8", body },
    ])
  })

  it("reorderLevel: PUT /order, 204 → undefined", async () => {
    const body = { parentId: null, orderedIds: [3, 1, 2] }
    const seen = capture(
      "put",
      "/admin/categories/order",
      () => new HttpResponse(null, { status: 204 })
    )
    await expect(categoryApi.reorderLevel(body)).resolves.toBeUndefined()
    expect(seen).toEqual([
      { method: "PUT", path: "/api/admin/categories/order", body },
    ])
  })

  it("deleteCategory: DELETE /{id}, 204 → undefined", async () => {
    const seen = capture(
      "delete",
      "/admin/categories/8",
      () => new HttpResponse(null, { status: 204 })
    )
    await expect(categoryApi.deleteCategory(8)).resolves.toBeUndefined()
    expect(seen[0]).toMatchObject({
      method: "DELETE",
      path: "/api/admin/categories/8",
    })
  })

  it("lỗi problem+json → ApiError có code và traceId", async () => {
    capture("delete", "/admin/categories/8", () =>
      HttpResponse.json(
        { code: "CATEGORY_IN_USE", errors: [], traceId: "t-1" },
        { status: 409, headers: { "content-type": "application/problem+json" } }
      )
    )
    await expect(categoryApi.deleteCategory(8)).rejects.toMatchObject({
      status: 409,
      code: "CATEGORY_IN_USE",
      traceId: "t-1",
    })
  })
})

describe("categoryKeys", () => {
  it("mọi key bắt đầu bằng all để invalidate một lần", () => {
    expect(categoryKeys.all).toEqual(["categories"])
    expect(categoryKeys.tree()).toEqual(["categories", "tree"])
    expect(categoryKeys.detail(5)).toEqual(["categories", "detail", 5])
    expect(categoryKeys.reorder()).toEqual(["categories", "reorder"])
  })
})
