import { describe, expect, it } from "vitest"

import { createQueryClient, STALE_TIME_MS } from "@/app/query-client"
import { shouldRetry } from "@/lib/api/retry"

describe("createQueryClient", () => {
  it("query: staleTime 30s, không tải lại khi quay lại tab, thử lại theo shouldRetry", () => {
    const { queries } = createQueryClient().getDefaultOptions()

    expect(queries?.staleTime).toBe(STALE_TIME_MS)
    expect(STALE_TIME_MS).toBe(30_000)
    expect(queries?.refetchOnWindowFocus).toBe(false)
    expect(queries?.retry).toBe(shouldRetry)
  })

  it("mutation không tự thử lại (tránh tạo trùng)", () => {
    expect(createQueryClient().getDefaultOptions().mutations?.retry).toBe(false)
  })

  it("mỗi lần gọi tạo client mới (cache không dùng chung giữa các test)", () => {
    expect(createQueryClient()).not.toBe(createQueryClient())
  })
})
