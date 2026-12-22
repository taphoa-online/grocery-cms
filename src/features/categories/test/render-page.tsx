import { render } from "@testing-library/react"
import { delay, http, HttpResponse } from "msw"

import { Providers } from "@/app/providers"
import { createQueryClient } from "@/app/query-client"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { API, server } from "@/test/msw-server"

import { CategoriesPage } from "../pages/categories-page"
import type { AdminCategory } from "../lib/types"
import { makeCategory } from "./category-fixtures"

export const TREE_URL = `${API}/admin/categories`

/** Trang danh mục kèm Toaster, QueryClient sạch, không thử lại query. */
export function renderCategoriesPage() {
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { retry: false } })
  render(
    <Providers client={client}>
      <TooltipProvider delayDuration={0}>
        <CategoriesPage />
        <Toaster />
      </TooltipProvider>
    </Providers>
  )
  return client
}

/**
 * Máy chủ giả có trạng thái: GET trả cây hiện tại, POST thêm vào cuối cấp (như backend). `onPost` trả
 * Response để giả lỗi; không trả thì thêm thật.
 */
export function fakeCategoryServer(
  initial: AdminCategory[],
  options: {
    onPost?: (body: Record<string, unknown>) => Response | undefined
    /** Giữ POST lại một lúc (thử bấm lưu lần hai khi đang chờ). */
    postDelayMs?: number
  } = {}
) {
  const state = {
    tree: structuredClone(initial),
    gets: 0,
    posts: [] as Array<Record<string, unknown>>,
    nextId: 1000,
  }
  server.use(
    http.get(TREE_URL, () => {
      state.gets += 1
      return HttpResponse.json(state.tree)
    }),
    http.post(TREE_URL, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      state.posts.push(body)
      if (options.postDelayMs) await delay(options.postDelayMs)
      const failure = options.onPost?.(body)
      if (failure) return failure
      const id = state.nextId++
      const parentId = (body.parentId as number | null) ?? null
      const created = makeCategory({
        id,
        parentId,
        name: body.name as string,
        description: (body.description as string | null) ?? null,
        slug: `slug-${id}`,
      })
      if (parentId === null) state.tree.push(created)
      else state.tree.find((r) => r.id === parentId)?.children.push(created)
      return HttpResponse.json(created, { status: 201 })
    })
  )
  return state
}

export function problem(status: number, code: string, traceId = "trace-1") {
  return HttpResponse.json(
    { code, errors: [], traceId },
    { status, headers: { "content-type": "application/problem+json" } }
  )
}
