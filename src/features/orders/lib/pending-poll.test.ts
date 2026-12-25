import { describe, expect, it } from "vitest"

import { PENDING_IDLE_MS, pendingBadgeText, shouldPoll } from "./pending-poll"

describe("shouldPoll", () => {
  const now = 10_000_000
  it.each([
    [{ lastInteractionAt: now, visible: true }, true],
    [{ lastInteractionAt: now - PENDING_IDLE_MS, visible: true }, true],
    [{ lastInteractionAt: now - PENDING_IDLE_MS - 1, visible: true }, false],
    [{ lastInteractionAt: now + 5_000, visible: true }, true],
    [{ lastInteractionAt: null, visible: true }, false],
    [{ lastInteractionAt: now, visible: false }, false],
  ])("%j → %s", (input, expected) => {
    expect(shouldPoll({ now, ...input })).toBe(expected)
  })
})

describe("pendingBadgeText", () => {
  it.each([
    [undefined, null],
    [0, null],
    [-1, null],
    [NaN, null],
    [1, "1"],
    [99, "99"],
    [100, "99+"],
  ])("%s → %s", (count, expected) => {
    expect(pendingBadgeText(count)).toBe(expected)
  })
})
