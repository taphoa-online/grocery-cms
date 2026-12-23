import { api as defaultApi, type Api } from "@/lib/api/client"

import type {
  AdminProduct,
  CreateProductBody,
  ProductImage,
  ProductListQuery,
  ProductPage,
  ReorderImagesBody,
  UpdateProductBody,
  UpdateStockBody,
} from "../lib/types"

const BASE = "/admin/products"

/** 5MB qua đường lên 1 Mbps mất khoảng 40 giây; mặc định 15 giây sẽ cắt giữa chừng (research R10). */
export const UPLOAD_TIMEOUT_MS = 120_000

/**
 * Lời gọi API sản phẩm (contracts/product-api.md). Không có logic: body dựng ở lib/product-form.ts, lỗi xử lý ở
 * lib/product-errors.ts và lib/upload-queue.ts. `client` chỉ để test truyền api trỏ vào máy chủ giả.
 */
export function createProductApi(client: Api = defaultApi) {
  return {
    fetchProducts: (query: ProductListQuery, signal?: AbortSignal) =>
      client.get<ProductPage>(BASE, { params: query, signal }),
    fetchProduct: (id: number, signal?: AbortSignal) =>
      client.get<AdminProduct>(`${BASE}/${id}`, { signal }),
    createProduct: (body: CreateProductBody) =>
      client.post<AdminProduct>(BASE, body),
    updateProduct: (id: number, body: UpdateProductBody) =>
      client.put<AdminProduct>(`${BASE}/${id}`, body),
    updateStock: (id: number, body: UpdateStockBody) =>
      client.put<AdminProduct>(`${BASE}/${id}/stock`, body),
    deleteProduct: (id: number) => client.delete(`${BASE}/${id}`),
    uploadImage: (
      id: number,
      file: File,
      options: {
        signal?: AbortSignal
        onProgress?: (fraction: number | null) => void
      } = {}
    ) => {
      const form = new FormData()
      form.append("file", file)
      return client.post<ProductImage>(`${BASE}/${id}/images`, form, {
        signal: options.signal,
        timeoutMs: UPLOAD_TIMEOUT_MS,
        onUploadProgress: options.onProgress,
      })
    },
    reorderImages: (id: number, body: ReorderImagesBody) =>
      client.put<void>(`${BASE}/${id}/images/order`, body),
    deleteImage: (id: number, imageId: number) =>
      client.delete(`${BASE}/${id}/images/${imageId}`),
  }
}

export const productApi = createProductApi()
