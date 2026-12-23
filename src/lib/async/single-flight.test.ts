import { describe, expect, it, vi } from "vitest"

import { createSingleFlight } from "./single-flight"

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe("createSingleFlight", () => {
  it("3 lời gọi đồng thời → hàm gốc chạy 1 lần, cùng kết quả", async () => {
    const gate = deferred<string>()
    const fn = vi.fn(() => gate.promise)
    const flight = createSingleFlight(fn)

    const all = Promise.all([flight.run(), flight.run(), flight.run()])
    gate.resolve("ok")

    await expect(all).resolves.toEqual(["ok", "ok", "ok"])
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it("xong rồi gọi tiếp → chạy lần mới", async () => {
    let n = 0
    const flight = createSingleFlight(async () => ++n)

    await expect(flight.run()).resolves.toBe(1)
    await expect(flight.run()).resolves.toBe(2)
  })

  it("lỗi → mọi người chờ cùng nhận lỗi, lần sau chạy lại", async () => {
    const gate = deferred<string>()
    const fn = vi.fn(() => gate.promise)
    const flight = createSingleFlight(fn)

    const a = flight.run()
    const b = flight.run()
    gate.reject(new Error("boom"))

    await expect(a).rejects.toThrow("boom")
    await expect(b).rejects.toThrow("boom")
    fn.mockResolvedValueOnce("ok")
    await expect(flight.run()).resolves.toBe("ok")
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it("isRunning theo trạng thái", async () => {
    const gate = deferred<void>()
    const flight = createSingleFlight(() => gate.promise)

    expect(flight.isRunning()).toBe(false)
    const run = flight.run()
    expect(flight.isRunning()).toBe(true)
    gate.resolve()
    await run
    expect(flight.isRunning()).toBe(false)
  })
})
