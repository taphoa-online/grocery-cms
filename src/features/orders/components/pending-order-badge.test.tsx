import { act, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createInteractionTracker } from "@/features/auth/session/interaction-tracker"
import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import { PENDING_IDLE_MS, PENDING_POLL_MS } from "../lib/pending-poll"
import {
  fakeOrderServer,
  type FakeOrderOptions,
} from "../test/fake-order-server"
import { makeOrder } from "../test/order-fixtures"
import { renderOrders } from "../test/render-orders"

const navName = (count?: string) =>
  count ? `${t.nav.orders}, ${t.nav.pendingOrders(count)}` : t.nav.orders
const navLink = (count?: string) =>
  screen.findByRole("link", { name: navName(count) })

let target: EventTarget
const interact = () => act(() => target.dispatchEvent(new Event("keydown")))
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

function setup(options: FakeOrderOptions = {}, path = "/") {
  target = new EventTarget()
  const tracker = createInteractionTracker(target, Date.now)
  tracker.start()
  const fake = fakeOrderServer([makeOrder()], options)
  return { ...fake, ...renderOrders(path, { sessionDeps: { tracker } }) }
}

beforeEach(() => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ["setInterval", "clearInterval", "Date"],
  })
})
afterEach(() => {
  vi.useRealTimers()
})

describe("Số đơn chờ trên thanh bên", () => {
  it("hiện số; có đơn mới thì số và danh sách đang mở cùng cập nhật", async () => {
    const { state } = setup({}, "/orders")
    await navLink("1")
    await screen.findByRole("link", { name: "DH00000001" })
    state.orders.unshift(makeOrder({ id: 2 }))
    interact()
    await pass(PENDING_POLL_MS)
    await navLink("2")
    expect(
      await screen.findByRole("link", { name: "DH00000002" })
    ).toBeInTheDocument()
  })

  it("không ai thao tác thì ngừng gọi; thao tác lại thì gọi ngay", async () => {
    const { state } = setup()
    await navLink("1")
    interact()
    await pass(PENDING_IDLE_MS)
    await waitFor(() => expect(state.counts).toBeGreaterThan(1))
    await pass(PENDING_POLL_MS)
    const whenIdle = state.counts
    await pass(30 * PENDING_POLL_MS)
    expect(state.counts).toBe(whenIdle)

    state.orders = []
    interact()
    await waitFor(() => expect(state.counts).toBe(whenIdle + 1))
    await navLink()
  })

  it("tải lại lỗi: giữ số cũ, không báo gì", async () => {
    const { state } = setup({
      onCount: (n) =>
        n > 1 ? problem(422, "SOMETHING", "trace-count") : undefined,
    })
    await navLink("1")
    interact()
    await pass(PENDING_POLL_MS)
    await waitFor(() => expect(state.counts).toBe(2))
    await navLink("1")
    expect(screen.queryByText(/trace-count/)).not.toBeInTheDocument()
  })

  it("không có đơn chờ → không hiện số", async () => {
    const { state } = setup()
    state.orders = []
    await waitFor(() => expect(state.counts).toBe(1))
    await navLink()
  })
})
