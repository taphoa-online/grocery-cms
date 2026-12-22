import { api as defaultApi, type Api } from "@/lib/api/client"

import type {
  AdminCategory,
  CategoryTree,
  CreateCategoryBody,
  ReorderBody,
  UpdateCategoryBody,
} from "../lib/types"

const BASE = "/admin/categories"

/**
 * Lời gọi API danh mục (contracts/category-api.md). Không có logic: dựng body ở lib/category-form.ts,
 * xử lý lỗi ở lib/category-errors.ts. `client` chỉ để test truyền api trỏ vào máy chủ giả.
 */
export function createCategoryApi(client: Api = defaultApi) {
  return {
    fetchCategoryTree: (signal?: AbortSignal) =>
      client.get<CategoryTree>(BASE, { signal }),
    fetchCategory: (id: number, signal?: AbortSignal) =>
      client.get<AdminCategory>(`${BASE}/${id}`, { signal }),
    createCategory: (body: CreateCategoryBody) =>
      client.post<AdminCategory>(BASE, body),
    updateCategory: (id: number, body: UpdateCategoryBody) =>
      client.put<AdminCategory>(`${BASE}/${id}`, body),
    reorderLevel: (body: ReorderBody) =>
      client.put<void>(`${BASE}/order`, body),
    deleteCategory: (id: number) => client.delete(`${BASE}/${id}`),
  }
}

export const categoryApi = createCategoryApi()
