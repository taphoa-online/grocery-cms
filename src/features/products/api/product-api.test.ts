import { http, HttpResponse } from "msw"
import { describe, expect, it, vi } from "vitest"

import { createApi } from "@/lib/api/client"
import { createHttp } from "@/lib/api/http"
import { API, server } from "@/test/msw-server"

import { createProductApi } from "./product-api"
import { productKeys } from "./product-keys"

const productApi = createProductApi(
  createApi(createHttp({ baseURL: API, generateRequestId: () => "req-1" }))
)

type Seen = { method: string; url: string; body: unknown; type: string | null }

function capture(status = 200, reply: unknown = { ok: true }) {
  const seen: Seen[] = []
  server.use(
    http.all(`${API}/*`, async ({ request }) => {
      const text = await request.text()
      const url = new URL(request.url)
      const type = request.headers.get("content-type")
      seen.push({
        method: request.method,
        url: url.pathname + url.search,
        body: type?.includes("json") ? JSON.parse(text) : text || undefined,
        type,
      })
      return status === 204
        ? new HttpResponse(null, { status })
        : HttpResponse.json(reply as object, { status })
    })
  )
  return seen
}

const info = {
  name: "Bia",
  categoryId: 1,
  unit: "lon",
  price: 1,
  barcode: null,
  description: null,
  brand: null,
  visible: true,
}

describe("productApi", () => {
  it("danh sách: gửi đủ tham số, bỏ tham số undefined", async () => {
    const seen = capture()
    await productApi.fetchProducts({
      page: 2,
      size: 20,
      q: "nuoc mam",
      visible: false,
      categoryId: undefined,
    })
    expect(seen[0]).toMatchObject({
      method: "GET",
      url: "/api/admin/products?page=2&size=20&q=nuoc+mam&visible=false",
    })
  })

  it("danh sách: huỷ được bằng signal", async () => {
    capture()
    const controller = new AbortController()
    controller.abort()
    await expect(
      productApi.fetchProducts({ page: 1, size: 20 }, controller.signal)
    ).rejects.toBeDefined()
  })

  it("chi tiết, tạo, sửa, chỉnh tồn, sắp ảnh: đúng đường dẫn và body", async () => {
    const seen = capture()
    const create = { ...info, sku: null, stock: 0 }
    const update = { ...info, sku: "A1", version: 3 }
    await productApi.fetchProduct(5)
    await productApi.createProduct(create)
    await productApi.updateProduct(5, update)
    await productApi.updateStock(5, { quantity: 80, version: 1 })
    await productApi.reorderImages(5, { orderedIds: [3, 1] })
    expect(seen.map(({ method, url, body }) => [method, url, body])).toEqual([
      ["GET", "/api/admin/products/5", undefined],
      ["POST", "/api/admin/products", create],
      ["PUT", "/api/admin/products/5", update],
      ["PUT", "/api/admin/products/5/stock", { quantity: 80, version: 1 }],
      ["PUT", "/api/admin/products/5/images/order", { orderedIds: [3, 1] }],
    ])
  })

  it("xoá sản phẩm, gỡ ảnh: 204 → undefined", async () => {
    const seen = capture(204)
    await expect(productApi.deleteProduct(5)).resolves.toBeUndefined()
    await expect(productApi.deleteImage(5, 9)).resolves.toBeUndefined()
    expect(seen.map((s) => `${s.method} ${s.url}`)).toEqual([
      "DELETE /api/admin/products/5",
      "DELETE /api/admin/products/5/images/9",
    ])
  })

  it("tải ảnh: multipart có boundary, phần tên `file`, báo tiến độ", async () => {
    const seen = capture(201, { id: 3 })
    const onProgress = vi.fn()
    await productApi.uploadImage(
      5,
      new File(["abc"], "a.jpg", { type: "image/jpeg" }),
      { onProgress }
    )
    expect(seen[0].url).toBe("/api/admin/products/5/images")
    expect(seen[0].type).toMatch(/^multipart\/form-data; ?boundary=/)
    expect(seen[0].body).toContain('name="file"; filename="a.jpg"')
    for (const [fraction] of onProgress.mock.calls)
      expect(fraction === null || (fraction >= 0 && fraction <= 1)).toBe(true)
  })
})

describe("productKeys", () => {
  it("lists là tiền tố của list, không phải của detail", () => {
    const params = { q: "", categoryId: null, status: "all", page: 1 } as const
    expect(productKeys.list(params).slice(0, 2)).toEqual(productKeys.lists())
    expect(productKeys.detail(1).slice(0, 2)).not.toEqual(productKeys.lists())
    expect(productKeys.detail(1)).not.toEqual(productKeys.detail(2))
  })
})
