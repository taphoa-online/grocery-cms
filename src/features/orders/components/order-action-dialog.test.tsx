import { act, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { createHold } from "@/features/auth/test/hold"
import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import { orderKeys } from "../api/order-keys"
import type { AdminOrder, OrderAction } from "../lib/types"
import {
  fakeOrderServer,
  type FakeOrderOptions,
} from "../test/fake-order-server"
import { makeOrder } from "../test/order-fixtures"
import { renderOrders } from "../test/render-orders"

const texts = t.orders.dialog
const actions = t.orders.actions
const button = (name: string) => screen.getByRole("button", { name })
const transfer = { method: "BANK_TRANSFER" } as const

async function open(
  action: OrderAction,
  order: AdminOrder = makeOrder(),
  options: FakeOrderOptions = {}
) {
  const user = userEvent.setup()
  const fake = fakeOrderServer([order], options)
  const view = renderOrders("/orders/1")
  await user.click(
    await screen.findByRole("button", { name: actions[action].button })
  )
  const dialog = await screen.findByRole("dialog")
  const submit = () => user.click(button(actions[action].button))
  return { user, dialog, submit, ...fake, ...view }
}
const closed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())

describe("Thao tác trên đơn", () => {
  it.each<[OrderAction, AdminOrder, object]>([
    ["CONFIRM", makeOrder(), { target: "status", status: "CONFIRMED" }],
    [
      "SHIP",
      makeOrder({ status: "CONFIRMED" }),
      { target: "status", status: "SHIPPING" },
    ],
    [
      "COMPLETE",
      makeOrder({ status: "SHIPPING" }),
      { target: "status", status: "COMPLETED" },
    ],
    [
      "RECEIVE_PAYMENT",
      makeOrder({ payment: transfer }),
      { target: "payment", status: "SUCCEEDED", reference: null },
    ],
    [
      "REFUND",
      makeOrder({
        status: "CANCELLED",
        payment: { ...transfer, status: "SUCCEEDED" },
      }),
      { target: "payment", status: "REFUNDED", reference: null },
    ],
  ])("%s: gửi đúng, báo xong, nút cũ biến mất", async (action, order, sent) => {
    const { submit, state } = await open(action, order)
    await submit()
    expect(await screen.findByText(actions[action].done)).toBeInTheDocument()
    await closed()
    expect(state.puts).toEqual([
      expect.objectContaining({ version: 0, ...sent }),
    ])
    expect(
      screen.queryByRole("button", { name: actions[action].button })
    ).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus())
  })

  it("chỉ có nút trong allowedActions; mã lạ bị bỏ", async () => {
    fakeOrderServer([
      makeOrder({ allowedActions: ["PRINT" as OrderAction, "SHIP"] }),
    ])
    renderOrders("/orders/1")
    await screen.findByRole("button", { name: actions.SHIP.button })
    for (const name of [actions.CANCEL.button, actions.CONFIRM.button])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument()
  })

  it("huỷ: thiếu lý do thì không gửi, focus vào ô; có lý do thì gửi chữ đã chuẩn hoá", async () => {
    const { user, submit, state, dialog } = await open("CANCEL")
    expect(dialog).toHaveTextContent(texts.stockReturned)
    await submit()
    expect(
      screen.getByText(t.orders.fieldErrors.required.reason)
    ).toBeInTheDocument()
    const input = screen.getByRole("textbox")
    expect(input).toHaveFocus()
    expect(state.puts).toHaveLength(0)
    await user.type(input, "  het   hang ")
    await submit()
    await closed()
    expect(state.puts[0]).toMatchObject({ reason: "het hang" })
  })

  it("Đóng thì không gửi gì", async () => {
    const { user, state } = await open("CONFIRM")
    await user.click(button(t.common.close))
    await closed()
    expect(state.puts).toHaveLength(0)
  })

  it("đang gửi: bấm tiếp và Esc không có tác dụng, chỉ gửi một lần", async () => {
    const hold = createHold()
    const { user, submit, state } = await open("CONFIRM", undefined, {
      onPut: async () => {
        await hold.wait()
        return undefined
      },
    })
    await submit()
    const sending = await screen.findByRole("button", { name: texts.sending })
    expect(sending).toBeDisabled()
    await user.click(sending)
    await user.keyboard("{Escape}")
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    hold.release()
    await closed()
    expect(state.puts).toHaveLength(1)
  })

  it("409 mà vẫn làm được: giữ hộp và chữ đã gõ, không tự gửi lại; gửi tiếp dùng version mới", async () => {
    const { user, submit, state, change } = await open("CANCEL")
    await user.type(screen.getByRole("textbox"), "het hang")
    change(1, "CONFIRMED")
    await submit()
    expect(await screen.findByText(texts.conflict)).toBeInTheDocument()
    expect(screen.getByRole("textbox")).toHaveValue("het hang")
    expect(state.puts).toHaveLength(1)
    await submit()
    await closed()
    expect(state.puts.map((p) => p.version)).toEqual([0, 1])
  })

  it("409 vì đơn đã đi hướng khác: đóng hộp, báo trạng thái mới", async () => {
    const { submit, state, change } = await open("CONFIRM")
    change(1, "CANCELLED", "FAILED")
    await submit()
    expect(
      await screen.findByText(texts.changedTo(t.orders.statuses.CANCELLED))
    ).toBeInTheDocument()
    await closed()
    expect(state.puts).toHaveLength(1)
  })

  it("tiền tới đúng lúc đơn tự huỷ: vẫn ghi nhận được, hộp nói đơn vẫn huỷ", async () => {
    const { submit, state, change, dialog } = await open(
      "RECEIVE_PAYMENT",
      makeOrder({ payment: transfer })
    )
    expect(dialog).not.toHaveTextContent(texts.staysCancelled)
    change(1, "CANCELLED", "FAILED")
    await submit()
    expect(await screen.findByText(texts.staysCancelled)).toBeInTheDocument()
    await submit()
    await closed()
    expect(state.orders[0].needsRefund).toBe(true)
  })

  it("đơn tải lại ngầm khi hộp đang mở: vẫn gửi version người dùng đang thấy", async () => {
    const { submit, state, change, client } = await open("CANCEL")
    change(1, "CONFIRMED")
    await act(() => client.invalidateQueries({ queryKey: orderKeys.detail(1) }))
    await userEvent.type(screen.getByRole("textbox"), "het hang")
    await submit()
    await screen.findByText(texts.conflict)
    expect(state.puts[0].version).toBe(0)
  })

  it("mất phản hồi nhưng máy chủ đã ghi: báo xong, không gửi lần hai", async () => {
    const { submit, state } = await open("CONFIRM", undefined, {
      afterPut: () => HttpResponse.error(),
    })
    await submit()
    expect(await screen.findByText(actions.CONFIRM.done)).toBeInTheDocument()
    await closed()
    expect(state.puts).toHaveLength(1)
  })

  it("mất mạng, máy chủ chưa ghi: báo chưa làm được, gửi lại được", async () => {
    const { submit, state } = await open("CONFIRM", undefined, {
      onPut: (n) => (n === 1 ? HttpResponse.error() : undefined),
    })
    await submit()
    expect(await screen.findByText(texts.notDone)).toBeInTheDocument()
    await submit()
    await closed()
    expect(state.orders[0].status).toBe("CONFIRMED")
  })

  it("đọc lại cũng lỗi: chưa rõ kết quả, khoá nút cho tới khi kiểm tra lại được", async () => {
    let offline = false
    const { user, submit, state } = await open("CONFIRM", undefined, {
      afterPut: () => {
        offline = true
        return HttpResponse.error()
      },
      onGet: () => (offline ? HttpResponse.error() : undefined),
    })
    await submit()
    expect(await screen.findByText(texts.unknownResult)).toBeInTheDocument()
    expect(button(actions.CONFIRM.button)).toBeDisabled()
    offline = false
    await user.click(button(texts.checkAgain))
    expect(await screen.findByText(actions.CONFIRM.done)).toBeInTheDocument()
    await closed()
    expect(state.puts).toHaveLength(1)
  })

  it("400 đúng ô → lỗi dưới ô; không đủ quyền → banner có mã tra cứu", async () => {
    const { user, submit } = await open("CANCEL", undefined, {
      onPut: (n) =>
        n === 1
          ? HttpResponse.json(
              {
                code: "VALIDATION_FAILED",
                errors: [
                  { field: "reason", reason: "INVALID_FORMAT", message: "sai" },
                ],
              },
              { status: 400 }
            )
          : problem(403, "AUTH_FORBIDDEN", "trace-403"),
    })
    const input = screen.getByRole("textbox")
    await user.type(input, "x")
    await submit()
    expect(await screen.findByText("sai")).toBeInTheDocument()
    await waitFor(() => expect(input).toHaveFocus())
    await submit()
    expect(await screen.findByRole("alert")).toHaveTextContent("trace-403")
  })

  it("đơn không còn → trang không tìm thấy", async () => {
    const { submit, state } = await open("CONFIRM")
    state.orders = []
    await submit()
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: t.orders.gone.title,
      })
    ).toBeInTheDocument()
  })
})
