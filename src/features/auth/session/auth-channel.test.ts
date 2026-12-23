import { describe, expect, it, vi } from "vitest"

import { createAuthChannel } from "./auth-channel"

/** BroadcastChannel giả: mọi instance cùng tên nhận tin của nhau (trừ chính nó). */
function fakeBroadcast() {
  const all = new Set<FakeChannel>()
  class FakeChannel {
    onmessage: ((event: MessageEvent) => void) | null = null
    closed = false
    readonly name: string
    constructor(name: string) {
      this.name = name
      all.add(this)
    }
    postMessage(data: unknown) {
      for (const other of all)
        if (other !== this && other.name === this.name && !other.closed)
          other.onmessage?.({ data } as MessageEvent)
    }
    close() {
      this.closed = true
      all.delete(this)
    }
  }
  return FakeChannel as unknown as typeof BroadcastChannel
}

describe("createAuthChannel", () => {
  it("vắng BroadcastChannel → post/subscribe/close không lỗi, không làm gì", () => {
    const channel = createAuthChannel("x", null)
    const listener = vi.fn()

    const unsubscribe = channel.subscribe(listener)
    channel.post({ type: "logout" })
    unsubscribe()
    channel.close()

    expect(listener).not.toHaveBeenCalled()
  })

  it("có BroadcastChannel → tab khác nhận tin, chính mình không", () => {
    const Ctor = fakeBroadcast()
    const tabA = createAuthChannel("auth", Ctor)
    const tabB = createAuthChannel("auth", Ctor)
    const onA = vi.fn()
    const onB = vi.fn()
    tabA.subscribe(onA)
    tabB.subscribe(onB)

    tabA.post({ type: "logout" })

    expect(onB).toHaveBeenCalledWith({ type: "logout" })
    expect(onA).not.toHaveBeenCalled()
  })

  it("huỷ đăng ký và close → không nhận nữa", () => {
    const Ctor = fakeBroadcast()
    const tabA = createAuthChannel("auth", Ctor)
    const tabB = createAuthChannel("auth", Ctor)
    const onB = vi.fn()
    const unsubscribe = tabB.subscribe(onB)

    unsubscribe()
    tabA.post({ type: "logout" })
    tabB.close()
    tabA.post({ type: "logout" })

    expect(onB).not.toHaveBeenCalled()
  })
})
