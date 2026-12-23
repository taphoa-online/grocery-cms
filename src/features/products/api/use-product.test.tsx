import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { STALE_TIME_MS } from "@/app/query-client"
import { problem } from "@/features/categories/test/render-page"

import {
  fakeProductServer,
  type FakeProductOptions,
} from "../test/fake-product-server"
import { makeProduct } from "../test/product-fixtures"
import { productKeys } from "./product-keys"
import { useProduct } from "./use-product"

function setup(options: FakeProductOptions = {}) {
  const { state, find } = fakeProductServer(
    [makeProduct({ id: 5, name: "Moi", version: 2 })],
    options
  )
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: STALE_TIME_MS } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  // Bản cũ vừa đặt vào cache (như ngay sau khi tạo hoặc mở lần trước).
  client.setQueryData(
    productKeys.detail(5),
    makeProduct({ id: 5, name: "Cu", version: 1 })
  )
  const { result } = renderHook(() => useProduct(5), { wrapper })
  return { state, find, result }
}

describe("useProduct", () => {
  it("có sẵn bản cũ → chưa đưa ra, chờ bản vừa tải", async () => {
    const { result, state } = setup()
    expect(result.current.product).toBeUndefined()
    await waitFor(() => expect(result.current.product?.name).toBe("Moi"))
    expect(result.current.product?.version).toBe(2)
    expect(state.gets).toEqual([5])
  })

  it("tải sau khi mở lỗi → không đưa bản cũ ra; thử lại được thì đưa", async () => {
    const { result } = setup({
      onGet: (_id, n) => (n === 1 ? problem(500, "INTERNAL_ERROR") : undefined),
    })
    await waitFor(() => expect(result.current.error).not.toBeNull())
    expect(result.current.product).toBeUndefined()
    await act(() => result.current.refetch())
    await waitFor(() => expect(result.current.product?.name).toBe("Moi"))
  })

  it("đã đưa ra rồi thì lỗi tải nền không lấy lại", async () => {
    const { result } = setup({
      onGet: (_id, n) => (n === 2 ? problem(500, "INTERNAL_ERROR") : undefined),
    })
    await waitFor(() => expect(result.current.product).toBeDefined())
    await act(() => result.current.refetch())
    await waitFor(() => expect(result.current.error).not.toBeNull())
    expect(result.current.product?.name).toBe("Moi")
  })
})
