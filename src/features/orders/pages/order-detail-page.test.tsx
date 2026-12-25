import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import { fakeOrderServer } from "../test/fake-order-server"
import { makeOrder } from "../test/order-fixtures"
import { renderOrders } from "../test/render-orders"

const texts = t.orders
const heading = () =>
  screen.findByRole("heading", { name: texts.detail.title("DH00000001") })

describe("Chi tiết đơn hàng", () => {
  it("hiện món, tiền, người nhận, thanh toán, lịch sử", async () => {
    fakeOrderServer([
      makeOrder({
        note: "Goi truoc\nkhi giao",
        payment: {
          method: "BANK_TRANSFER",
          status: "SUCCEEDED",
          reference: "FT24",
          paidAt: "2026-12-25T03:00:00Z",
        },
        status: "CANCELLED",
      }),
    ])
    renderOrders("/orders/1")
    await heading()
    expect(screen.getByRole("link", { name: "Coca lon" })).toHaveAttribute(
      "href",
      "/products/3"
    )
    expect(
      screen.getByText(texts.detail.unitPrice("12.000đ", "20", "lon"))
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "0901234567" })).toHaveAttribute(
      "href",
      "tel:0901234567"
    )
    expect(screen.getByText("12 Le Loi, Ben Thanh, TP HCM")).toBeInTheDocument()
    expect(screen.getByText(/Goi truoc/)).toBeInTheDocument()
    expect(screen.getByText("FT24")).toBeInTheDocument()
    expect(screen.getByText("10:00 25/12/2026")).toBeInTheDocument()
    expect(screen.getByText(texts.history.events.PLACED)).toBeInTheDocument()
    expect(
      screen.getByText(texts.detail.refundBanner("260.000đ"))
    ).toBeInTheDocument()
    expect(screen.queryByText(texts.detail.discount)).not.toBeInTheDocument()
  })

  it("không có đơn → báo, có lối về danh sách; id sai → trang 404", async () => {
    fakeOrderServer([])
    renderOrders("/orders/99")
    expect(await screen.findByRole("alert")).toHaveTextContent(texts.gone.title)
    expect(
      screen.getByRole("link", { name: texts.backToList })
    ).toHaveAttribute("href", "/orders")
  })

  it("id không phải số → trang 404, không gọi API", async () => {
    const { state } = fakeOrderServer([])
    renderOrders("/orders/abc")
    expect(
      await screen.findByRole("heading", { name: t.notFound.title })
    ).toBeInTheDocument()
    expect(state.gets).toBe(0)
  })

  it("tải lỗi → mã tra cứu, Thử lại được", async () => {
    const user = userEvent.setup()
    fakeOrderServer([makeOrder()], {
      onGet: (n) =>
        n === 1 ? problem(500, "INTERNAL_ERROR", "trace-500") : undefined,
    })
    renderOrders("/orders/1")
    expect(await screen.findByRole("alert")).toHaveTextContent("trace-500")
    await user.click(screen.getByRole("button", { name: t.common.retry }))
    expect(await heading()).toBeInTheDocument()
  })
})
