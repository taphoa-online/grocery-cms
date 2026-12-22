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

type Body = Record<string, unknown>

/** Tìm danh mục và cấp chứa nó trong cây giả. */
export function locate(tree: AdminCategory[], id: number) {
  for (const root of tree) {
    if (root.id === id) return { node: root, level: tree }
    const child = root.children.find((c) => c.id === id)
    if (child) return { node: child, level: root.children }
  }
  return null
}

/**
 * Máy chủ giả có trạng thái, làm như backend: GET cây / chi tiết; POST thêm vào cuối cấp; PUT kiểm
 * `version` (lệch → 409), đổi cha thì chuyển xuống cuối cấp mới, tăng version; PUT /order kiểm đủ id của
 * cấp (lệch → 422, cha không còn → 404) rồi đổi thứ tự; DELETE còn con → 409 IN_USE, không có → 404.
 * `onPost`/`onPut`/`onOrder`/`onDelete` trả Response để giả lỗi; không trả thì làm thật.
 */
export function fakeCategoryServer(
  initial: AdminCategory[],
  options: {
    onPost?: (body: Body) => Response | undefined
    onPut?: (id: number, body: Body) => Response | undefined
    onOrder?: (body: Body) => Response | undefined
    onDelete?: (id: number) => Response | undefined
    /** Giữ POST lại một lúc (thử bấm lưu lần hai khi đang chờ). */
    postDelayMs?: number
    /** Giữ PUT /order lại một lúc (thấy chỉ báo đang lưu, thả liên tiếp khi lượt trước chưa xong). */
    orderDelayMs?: number
    /** Giữ PUT /order tới khi promise xong — test tự quyết lúc máy chủ trả lời (không đua thời gian). */
    holdOrder?: () => Promise<void>
  } = {}
) {
  const state = {
    tree: structuredClone(initial),
    gets: 0,
    posts: [] as Body[],
    puts: [] as Array<{ id: number; body: Body }>,
    orders: [] as Body[],
    deletes: [] as number[],
    nextId: 1000,
  }
  server.use(
    http.get(TREE_URL, () => {
      state.gets += 1
      return HttpResponse.json(state.tree)
    }),
    http.get(`${TREE_URL}/:id`, ({ params }) => {
      const found = locate(state.tree, Number(params.id))
      return found
        ? HttpResponse.json(found.node)
        : problem(404, "CATEGORY_NOT_FOUND", "trace-404")
    }),
    // Khai báo trước `/:id` để "order" không bị hiểu là một id.
    http.put(`${TREE_URL}/order`, async ({ request }) => {
      const body = (await request.json()) as Body
      state.orders.push(body)
      if (options.orderDelayMs) await delay(options.orderDelayMs)
      if (options.holdOrder) await options.holdOrder()
      const failure = options.onOrder?.(body)
      if (failure) return failure
      const parentId = (body.parentId as number | null) ?? null
      const level =
        parentId === null
          ? state.tree
          : state.tree.find((r) => r.id === parentId)?.children
      if (!level) return problem(404, "CATEGORY_NOT_FOUND", "trace-404")
      const ids = body.orderedIds as number[]
      const current = level.map((c) => c.id)
      const same =
        ids.length === current.length && ids.every((id) => current.includes(id))
      if (!same) return problem(422, "CATEGORY_ORDER_INVALID", "trace-422")
      const reordered = ids.map((id, i) => ({
        ...(level.find((c) => c.id === id) as AdminCategory),
        sortOrder: i,
      }))
      level.splice(0, level.length, ...reordered)
      return new HttpResponse(null, { status: 204 })
    }),
    http.put(`${TREE_URL}/:id`, async ({ request, params }) => {
      const id = Number(params.id)
      const body = (await request.json()) as Body
      state.puts.push({ id, body })
      const failure = options.onPut?.(id, body)
      if (failure) return failure
      const found = locate(state.tree, id)
      if (!found) return problem(404, "CATEGORY_NOT_FOUND", "trace-404")
      if (found.node.version !== body.version)
        return problem(409, "CATEGORY_VERSION_CONFLICT", "trace-409")
      const parentId = (body.parentId as number | null) ?? null
      const updated: AdminCategory = {
        ...found.node,
        name: body.name as string,
        description: (body.description as string | null) ?? null,
        visible: body.visible as boolean,
        parentId,
        version: found.node.version + 1,
      }
      if (parentId === found.node.parentId) {
        found.level[found.level.indexOf(found.node)] = updated
      } else {
        found.level.splice(found.level.indexOf(found.node), 1)
        const target =
          parentId === null
            ? state.tree
            : state.tree.find((r) => r.id === parentId)?.children
        target?.push(updated)
      }
      return HttpResponse.json(updated)
    }),
    http.delete(`${TREE_URL}/:id`, ({ params }) => {
      const id = Number(params.id)
      state.deletes.push(id)
      const failure = options.onDelete?.(id)
      if (failure) return failure
      const found = locate(state.tree, id)
      if (!found) return problem(404, "CATEGORY_NOT_FOUND", "trace-404")
      if (found.node.children.length > 0)
        return problem(409, "CATEGORY_IN_USE", "trace-in-use")
      found.level.splice(found.level.indexOf(found.node), 1)
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(TREE_URL, async ({ request }) => {
      const body = (await request.json()) as Body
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
