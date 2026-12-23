import { onlineManager } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import { createQueryClient, STALE_TIME_MS } from "@/app/query-client"
import { shouldRetry } from "@/lib/api/retry"

describe("createQueryClient", () => {
  afterEach(() => onlineManager.setOnline(true))

  it("mất mạng: vẫn gửi để báo lỗi ngay, không treo rồi tự gửi khi có mạng lại", async () => {
    onlineManager.setOnline(false)
    const client = createQueryClient()
    const failed = new Error("offline")
    const save = vi.fn().mockRejectedValue(failed)

    await expect(
      client.getMutationCache().build(client, { mutationFn: save }).execute({})
    ).rejects.toBe(failed)
    await expect(
      client.fetchQuery({ queryKey: ["x"], queryFn: save, retry: false })
    ).rejects.toBe(failed)

    onlineManager.setOnline(true)
    await client.resumePausedMutations()
    expect(save).toHaveBeenCalledTimes(2)
  })

  it("có mạng lại → tải lại dữ liệu đang xem", () => {
    expect(
      createQueryClient().getDefaultOptions().queries?.refetchOnReconnect
    ).toBe(true)
  })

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
