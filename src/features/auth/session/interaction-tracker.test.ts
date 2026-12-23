import { describe, expect, it } from "vitest"

import { createInteractionTracker } from "./interaction-tracker"

function setup() {
  const target = new EventTarget()
  let now = 1_000
  const tracker = createInteractionTracker(target, () => now)
  return {
    target,
    tracker,
    setNow: (value: number) => {
      now = value
    },
  }
}

describe("createInteractionTracker", () => {
  it("chưa tương tác → null", () => {
    expect(setup().tracker.lastInteractionAt()).toBeNull()
  })

  it.each(["keydown", "pointerdown"])("%s → ghi giờ", (type) => {
    const { target, tracker, setNow } = setup()
    tracker.start()
    setNow(5_000)

    target.dispatchEvent(new Event(type))

    expect(tracker.lastInteractionAt()).toBe(5_000)
  })

  it.each(["pointermove", "wheel", "scroll", "mousemove"])(
    "%s → không tính",
    (type) => {
      const { target, tracker } = setup()
      tracker.start()

      target.dispatchEvent(new Event(type))

      expect(tracker.lastInteractionAt()).toBeNull()
    }
  )

  it("chưa start → không nghe", () => {
    const { target, tracker } = setup()

    target.dispatchEvent(new Event("keydown"))

    expect(tracker.lastInteractionAt()).toBeNull()
  })

  it("stop() gỡ listener; start hai lần không nghe trùng", () => {
    const { target, tracker, setNow } = setup()
    tracker.start()
    tracker.start()
    target.dispatchEvent(new Event("keydown"))
    tracker.stop()
    setNow(9_000)

    target.dispatchEvent(new Event("keydown"))

    expect(tracker.lastInteractionAt()).toBe(1_000)
  })

  it("onNextInteraction → gọi đúng một lần ở tương tác kế tiếp, sau khi đã ghi giờ", () => {
    const { target, tracker, setNow } = setup()
    tracker.start()
    const seen: Array<number | null> = []
    tracker.onNextInteraction(() => seen.push(tracker.lastInteractionAt()))
    setNow(5_000)

    target.dispatchEvent(new Event("pointermove"))
    expect(seen).toEqual([])
    target.dispatchEvent(new Event("keydown"))
    target.dispatchEvent(new Event("keydown"))

    expect(seen).toEqual([5_000])
  })

  it("onNextInteraction huỷ trước → không gọi", () => {
    const { target, tracker } = setup()
    tracker.start()
    let called = 0
    const cancel = tracker.onNextInteraction(() => called++)

    cancel()
    target.dispatchEvent(new Event("keydown"))

    expect(called).toBe(0)
  })

  it("markInteraction() ghi giờ hiện tại (đăng nhập xong coi là có tương tác)", () => {
    const { tracker, setNow } = setup()
    setNow(7_000)

    tracker.markInteraction()

    expect(tracker.lastInteractionAt()).toBe(7_000)
  })
})
