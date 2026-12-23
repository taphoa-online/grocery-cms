import { http, HttpResponse } from "msw"

import type { AdminCategory } from "@/features/categories/lib/types"
import { problem, TREE_URL } from "@/features/categories/test/render-page"
import { API, server } from "@/test/msw-server"

import type { AdminProduct, ProductImage } from "../lib/types"
import { makeProduct } from "./product-fixtures"

export const PRODUCTS_URL = `${API}/admin/products`

type Body = Record<string, unknown>
/** Trả Response để giả lỗi; không trả thì làm thật. `n` = số lần gọi (từ 1). */
type Hook<A extends unknown[]> = (
  ...args: A
) => Response | undefined | Promise<Response | undefined>

export type FakeProductOptions = {
  categories?: AdminCategory[]
  onCategories?: (n: number) => Response | undefined
  onList?: Hook<[URLSearchParams, number]>
  onGet?: Hook<[number, number]>
  onPost?: Hook<[Body, number]>
  onPut?: Hook<[number, Body, number]>
  onStock?: Hook<[number, Body, number]>
  onDelete?: Hook<[number]>
  /** Gọi trước khi lưu ảnh. */
  onUpload?: Hook<[string, number]>
  /** Gọi SAU khi đã lưu ảnh: giả mất phản hồi mà ảnh vẫn vào máy chủ. */
  afterUpload?: Hook<[string, number]>
  onOrder?: Hook<[number[], number]>
  onDeleteImage?: Hook<[number]>
}

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[\u0111\u0110]/g, "d")
    .toLowerCase()

/**
 * Máy chủ sản phẩm giả có trạng thái, làm như backend 004: hai `version` độc lập, danh sách không có
 * `description`, trùng tên / SKU / mã vạch → 409, tối đa 8 ảnh, sắp ảnh phải đủ id. Thêm cả cây danh mục.
 */
export function fakeProductServer(
  initial: AdminProduct[],
  options: FakeProductOptions = {}
) {
  const state = {
    products: structuredClone(initial),
    categories: options.categories ?? [],
    categoryGets: 0,
    lists: [] as URLSearchParams[],
    gets: [] as number[],
    posts: [] as Body[],
    puts: [] as Array<{ id: number; body: Body }>,
    stocks: [] as Array<{ id: number; body: Body }>,
    deletes: [] as number[],
    /** Tên tệp theo thứ tự máy chủ nhận. */
    uploads: [] as string[],
    /** Số lượt tải ảnh cùng lúc cao nhất. */
    maxParallelUploads: 0,
    orders: [] as number[][],
    imageDeletes: [] as number[],
    nextId: 1000,
    nextImageId: 500,
  }
  const find = (id: number) => state.products.find((p) => p.id === id)
  const notFound = () => problem(404, "PRODUCT_NOT_FOUND", "trace-404")
  let activeUploads = 0

  function duplicated(body: Body, exceptId: number | null) {
    const others = state.products.filter((p) => p.id !== exceptId)
    const same = (a: unknown, b: unknown) =>
      String(a).toLowerCase() === String(b).toLowerCase()
    if (others.some((p) => same(p.name, body.name)))
      return problem(409, "PRODUCT_NAME_DUPLICATED", "trace-name")
    if (body.sku && others.some((p) => same(p.sku, body.sku)))
      return problem(409, "PRODUCT_SKU_DUPLICATED", "trace-sku")
    if (body.barcode && others.some((p) => p.barcode === body.barcode))
      return problem(409, "PRODUCT_BARCODE_DUPLICATED", "trace-barcode")
    return undefined
  }

  const categoryName = (id: unknown) =>
    state.categories
      .flatMap((root) => [root, ...root.children])
      .find((c) => c.id === id)?.name ?? "Nuoc ngot"

  server.use(
    http.get(TREE_URL, () => {
      state.categoryGets += 1
      return (
        options.onCategories?.(state.categoryGets) ??
        HttpResponse.json(state.categories)
      )
    }),
    http.get(PRODUCTS_URL, async ({ request }) => {
      const query = new URL(request.url).searchParams
      state.lists.push(query)
      const failure = await options.onList?.(query, state.lists.length)
      if (failure) return failure
      const q = fold(query.get("q") ?? "")
      const categoryId = Number(query.get("categoryId") ?? 0)
      const inCategory = new Set(
        state.categories
          .filter((c) => c.id === categoryId)
          .flatMap((c) => c.children.map((child) => child.id))
          .concat(categoryId)
      )
      const visible = query.get("visible")
      const matched = state.products.filter(
        (p) =>
          (!q || fold(`${p.name} ${p.sku} ${p.barcode ?? ""}`).includes(q)) &&
          (!categoryId || inCategory.has(p.categoryId)) &&
          (visible === null || String(p.visible) === visible)
      )
      const page = Number(query.get("page") ?? 1)
      const size = Number(query.get("size") ?? 20)
      return HttpResponse.json({
        items: matched
          .slice((page - 1) * size, page * size)
          .map((p) => ({ ...p, description: undefined })),
        page,
        size,
        totalItems: matched.length,
        totalPages: Math.ceil(matched.length / size),
      })
    }),
    http.get(`${PRODUCTS_URL}/:id`, async ({ params }) => {
      const id = Number(params.id)
      state.gets.push(id)
      const failure = await options.onGet?.(id, state.gets.length)
      if (failure) return failure
      const product = find(id)
      return product ? HttpResponse.json(product) : notFound()
    }),
    http.post(PRODUCTS_URL, async ({ request }) => {
      const body = (await request.json()) as Body
      state.posts.push(body)
      const failure =
        (await options.onPost?.(body, state.posts.length)) ??
        duplicated(body, null)
      if (failure) return failure
      const id = state.nextId++
      const { stock, sku, ...rest } = body
      const created = makeProduct({
        id,
        ...(rest as Partial<AdminProduct>),
        categoryName: categoryName(body.categoryId),
        ...(sku ? { sku: sku as string } : {}),
        stock: { quantity: stock as number },
      })
      state.products.unshift(created)
      return HttpResponse.json(created, { status: 201 })
    }),
    // Khai báo trước `/:id`.
    http.put(`${PRODUCTS_URL}/:id/stock`, async ({ request, params }) => {
      const id = Number(params.id)
      const body = (await request.json()) as Body
      state.stocks.push({ id, body })
      const failure = await options.onStock?.(id, body, state.stocks.length)
      if (failure) return failure
      const product = find(id)
      if (!product) return notFound()
      if (product.stock.version !== body.version)
        return problem(409, "PRODUCT_STOCK_CONFLICT", "trace-stock")
      product.stock = {
        ...product.stock,
        quantity: body.quantity as number,
        version: product.stock.version + 1,
      }
      return HttpResponse.json(product)
    }),
    http.put(
      `${PRODUCTS_URL}/:id/images/order`,
      async ({ request, params }) => {
        const { orderedIds } = (await request.json()) as {
          orderedIds: number[]
        }
        state.orders.push(orderedIds)
        const failure = await options.onOrder?.(orderedIds, state.orders.length)
        if (failure) return failure
        const product = find(Number(params.id))
        if (!product) return notFound()
        const current = product.images.map((i) => i.id)
        if (
          orderedIds.length !== current.length ||
          !orderedIds.every((id) => current.includes(id))
        )
          return problem(422, "PRODUCT_IMAGE_ORDER_INVALID", "trace-order")
        product.images = orderedIds.map((id, sortOrder) => ({
          ...(product.images.find((i) => i.id === id) as ProductImage),
          sortOrder,
        }))
        return new HttpResponse(null, { status: 204 })
      }
    ),
    http.put(`${PRODUCTS_URL}/:id`, async ({ request, params }) => {
      const id = Number(params.id)
      const body = (await request.json()) as Body
      state.puts.push({ id, body })
      const failure = await options.onPut?.(id, body, state.puts.length)
      if (failure) return failure
      const product = find(id)
      if (!product) return notFound()
      if (product.version !== body.version)
        return problem(409, "PRODUCT_VERSION_CONFLICT", "trace-409")
      const duplicate = duplicated(body, id)
      if (duplicate) return duplicate
      // Trường thiếu bị xoá trắng, như backend.
      Object.assign(product, {
        brand: null,
        barcode: null,
        description: null,
        ...body,
        categoryName: categoryName(body.categoryId),
        version: product.version + 1,
      })
      return HttpResponse.json(product)
    }),
    http.delete(`${PRODUCTS_URL}/:id/images/:imageId`, async ({ params }) => {
      const imageId = Number(params.imageId)
      state.imageDeletes.push(imageId)
      const failure = await options.onDeleteImage?.(imageId)
      if (failure) return failure
      const product = find(Number(params.id))
      if (!product) return notFound()
      if (!product.images.some((i) => i.id === imageId))
        return problem(404, "PRODUCT_IMAGE_NOT_FOUND", "trace-image")
      product.images = product.images.filter((i) => i.id !== imageId)
      return new HttpResponse(null, { status: 204 })
    }),
    http.delete(`${PRODUCTS_URL}/:id`, async ({ params }) => {
      const id = Number(params.id)
      state.deletes.push(id)
      const failure = await options.onDelete?.(id)
      if (failure) return failure
      if (!find(id)) return notFound()
      state.products = state.products.filter((p) => p.id !== id)
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(`${PRODUCTS_URL}/:id/images`, async ({ request, params }) => {
      activeUploads += 1
      state.maxParallelUploads = Math.max(
        state.maxParallelUploads,
        activeUploads
      )
      try {
        const name = /filename="([^"]*)"/.exec(await request.text())?.[1] ?? ""
        state.uploads.push(name)
        const n = state.uploads.length
        const failure = await options.onUpload?.(name, n)
        if (failure) return failure
        const product = find(Number(params.id))
        if (!product) return notFound()
        if (product.images.length >= 8)
          return problem(422, "PRODUCT_IMAGE_LIMIT_REACHED", "trace-limit")
        const id = state.nextImageId++
        const image = {
          id,
          url: `/api/images/${name}`,
          sortOrder: product.images.length,
        }
        product.images = [...product.images, image]
        return (
          (await options.afterUpload?.(name, n)) ??
          HttpResponse.json(image, { status: 201 })
        )
      } finally {
        activeUploads -= 1
      }
    })
  )

  return { state, find }
}
