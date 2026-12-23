import { describe, expect, it } from "vitest"

import {
  proactiveRefreshDelayMs,
  shouldRefreshProactively,
} from "./proactive-refresh"

const NOW = 1_000_000

const fresh = (lifetimeMs: number) => ({
  expiresAt: NOW + lifetimeMs,
  lifetimeMs,
  now: NOW,
})

describe("proactiveRefreshDelayMs", () => {
  it("thẻ 300 s mới nhận → hẹn sau 240 s (trước 60 s)", () => {
    expect(proactiveRefreshDelayMs(fresh(300_000))).toBe(240_000)
  })

  it("thẻ 30 s → hẹn sau 15 s (lead = nửa tuổi thẻ, không gia hạn liên tục)", () => {
    expect(proactiveRefreshDelayMs(fresh(30_000))).toBe(15_000)
  })

  it("thẻ 120 s → biên: lead 60 s = nửa tuổi thẻ → 60 s", () => {
    expect(proactiveRefreshDelayMs(fresh(120_000))).toBe(60_000)
  })

  it("còn ít hơn lead → 0", () => {
    expect(
      proactiveRefreshDelayMs({
        expiresAt: NOW + 30_000,
        lifetimeMs: 300_000,
        now: NOW,
      })
    ).toBe(0)
  })

  it("đã quá hạn → 0", () => {
    expect(
      proactiveRefreshDelayMs({
        expiresAt: NOW - 1,
        lifetimeMs: 300_000,
        now: NOW,
      })
    ).toBe(0)
  })

  it.each([0, -1])("lifetimeMs %i → 0", (lifetimeMs) => {
    expect(
      proactiveRefreshDelayMs({ expiresAt: NOW + 1000, lifetimeMs, now: NOW })
    ).toBe(0)
  })

  it("maxLeadMs tuỳ chỉnh", () => {
    expect(
      proactiveRefreshDelayMs({ ...fresh(300_000), maxLeadMs: 10_000 })
    ).toBe(290_000)
  })

  it.each([
    { expiresAt: Number.NaN, lifetimeMs: 300_000, now: NOW },
    { expiresAt: NOW, lifetimeMs: 300_000, now: Number.NaN },
    { expiresAt: NOW, lifetimeMs: Number.NaN, now: NOW },
  ])("NaN → null (%j)", (input) => {
    expect(proactiveRefreshDelayMs(input)).toBeNull()
  })
})

describe("shouldRefreshProactively", () => {
  const FIVE_MIN = 300_000

  it("tương tác 10 s trước, cửa sổ 5 phút → true", () => {
    expect(
      shouldRefreshProactively({
        now: NOW,
        lastInteractionAt: NOW - 10_000,
        idleWindowMs: FIVE_MIN,
      })
    ).toBe(true)
  })

  it("đúng 5 phút → true; 5 phút + 1 ms → false", () => {
    expect(
      shouldRefreshProactively({
        now: NOW,
        lastInteractionAt: NOW - FIVE_MIN,
        idleWindowMs: FIVE_MIN,
      })
    ).toBe(true)
    expect(
      shouldRefreshProactively({
        now: NOW,
        lastInteractionAt: NOW - FIVE_MIN - 1,
        idleWindowMs: FIVE_MIN,
      })
    ).toBe(false)
  })

  it("cửa sổ 30 s: tương tác 31 s trước → false", () => {
    expect(
      shouldRefreshProactively({
        now: NOW,
        lastInteractionAt: NOW - 31_000,
        idleWindowMs: 30_000,
      })
    ).toBe(false)
  })

  it("chưa tương tác → false", () => {
    expect(
      shouldRefreshProactively({
        now: NOW,
        lastInteractionAt: null,
        idleWindowMs: FIVE_MIN,
      })
    ).toBe(false)
  })

  it("tương tác 'trong tương lai' (đồng hồ lùi) → true", () => {
    expect(
      shouldRefreshProactively({
        now: NOW,
        lastInteractionAt: NOW + 5_000,
        idleWindowMs: FIVE_MIN,
      })
    ).toBe(true)
  })
})
