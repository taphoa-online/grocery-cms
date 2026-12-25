import { act, fireEvent, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import { fakeOrderServer, manyOrders } from "../test/fake-order-server"
import { makeOrder } from "../test/order-fixtures"
import { renderOrders } from "../test/render-orders"

const texts = t.orders
const link = (code: string) => screen.findByRole("link", { name: code })
const viewSelect = () =>
  screen.getByRole("combobox", { name: texts.filters.view })
const searchBox = () => screen.getByRole("searchbox")

describe("Danh sách đơn hàng", () => {
  it("dòng: mã, khách, tiền, cách trả, trạng thái, hạn chuyển khoản", async () => {
    fakeOrderServer([
      makeOrder({ id: 1 }),
      makeOrder({
        id: 2,
        payment: { method: "BANK_TRANSFER", dueAt: "2099-01-01T08:00:00Z" },
      }),
      makeOrder({
        id: 3,
        status: "CANCELLED",
        payment: { method: "BANK_TRANSFER", status: "SUCCEEDED" },
      }),
    ])
    renderOrders()
    const row = async (code: string) => (await link(code)).closest("tr")!
    const cod = await row("DH00000001")
    expect(cod).toHaveTextContent("Customer 1")
    expect(cod).toHaveTextContent("0901234567")
    expect(cod).toHaveTextContent("260.000đ")
    expect(cod).toHaveTextContent(texts.collectOnDelivery)
    expect(cod).toHaveTextContent(texts.statuses.PENDING)
    expect(await row("DH00000002")).toHaveTextContent(
      texts.dueAt("15:00 01/01/2099")
    )
    expect(await row("DH00000003")).toHaveTextContent(texts.needsRefund)
  })

  it("tìm số điện thoại: gửi cho máy chủ nhưng không lên đường dẫn; vào chi tiết rồi quay lại vẫn còn", async () => {
    const user = userEvent.setup()
    const { state } = fakeOrderServer([makeOrder({ id: 1 })])
    const { router } = renderOrders("/orders?view=pending")
    await link("DH00000001")
    await user.type(searchBox(), "0901234567{Enter}")
    await waitFor(() => expect(state.lists.at(-1)!.get("q")).toBe("0901234567"))
    expect(router.state.location.search).toBe("?view=pending")

    await user.click(await link("DH00000001"))
    await screen.findByRole("heading", {
      name: texts.detail.title("DH00000001"),
    })
    expect(router.state.location.pathname).toBe("/orders/1")
    expect(router.state.location.search).toBe("")
    await user.click(screen.getByRole("link", { name: texts.backToList }))
    await link("DH00000001")
    expect(searchBox()).toHaveValue("0901234567")
    expect(viewSelect()).toHaveValue("pending")
    expect(router.state.location.search).toBe("?view=pending")
  })

  it("đổi bộ lọc hoặc sang trang không làm mất từ khoá; đổi bộ lọc về trang 1", async () => {
    const user = userEvent.setup()
    const { state } = fakeOrderServer(manyOrders(45))
    const { router } = renderOrders()
    await link("DH00000045")
    await user.type(searchBox(), "customer{Enter}")
    await waitFor(() => expect(state.lists.at(-1)!.get("q")).toBe("customer"))
    await user.click(
      await screen.findByRole("link", { name: t.common.pagination.page(2) })
    )
    await waitFor(() => expect(state.lists.at(-1)!.get("page")).toBe("2"))
    expect(state.lists.at(-1)!.get("q")).toBe("customer")

    await user.selectOptions(viewSelect(), "refund")
    await screen.findByText(texts.noMatchTitle)
    const last = state.lists.at(-1)!
    expect(last.get("page")).toBe("1")
    expect(last.get("q")).toBe("customer")
    expect(last.get("status")).toBe("CANCELLED")
    expect(last.get("paymentStatus")).toBe("SUCCEEDED")

    await user.click(
      screen.getAllByRole("button", { name: texts.filters.clear })[0]
    )
    await link("DH00000045")
    expect(searchBox()).toHaveValue("")
    expect(router.state.location.search).toBe("")
  })

  it("ngày: gửi nguyên YYYY-MM-DD; năm đang gõ dở không gửi, không xoá ô; ngược khoảng thì báo", async () => {
    const { state } = fakeOrderServer([makeOrder()])
    const { router } = renderOrders()
    await link("DH00000001")
    const from = screen.getByLabelText(texts.filters.from)
    fireEvent.change(from, { target: { value: "0002-12-25" } })
    expect(from).toHaveValue("0002-12-25")
    expect(router.state.location.search).toBe("")
    fireEvent.change(from, { target: { value: "2026-12-25" } })
    await waitFor(() =>
      expect(state.lists.at(-1)!.get("from")).toBe("2026-12-25")
    )
    fireEvent.change(screen.getByLabelText(texts.filters.to), {
      target: { value: "2026-12-24" },
    })
    expect(
      await screen.findByText(texts.filters.invalidRange)
    ).toBeInTheDocument()
    expect(from).toHaveAttribute("aria-invalid", "true")
    await act(() => router.navigate("/orders"))
    await waitFor(() => expect(from).toHaveValue(""))
  })

  it("trang vượt cuối → về trang cuối; chưa có đơn → trạng thái rỗng", async () => {
    fakeOrderServer(manyOrders(21))
    const { router } = renderOrders("/orders?page=9")
    await link("DH00000001")
    expect(router.state.location.search).toBe("?page=2")
  })

  it("chưa có đơn nào", async () => {
    fakeOrderServer([])
    renderOrders()
    expect(await screen.findByText(texts.emptyTitle)).toBeInTheDocument()
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument()
  })

  it("không tải được → mã tra cứu, Thử lại được", async () => {
    const user = userEvent.setup()
    fakeOrderServer([makeOrder()], {
      onList: (_q, n) =>
        n === 1 ? problem(500, "INTERNAL_ERROR", "trace-500") : undefined,
    })
    renderOrders()
    expect(await screen.findByRole("alert")).toHaveTextContent("trace-500")
    await user.click(screen.getByRole("button", { name: t.common.retry }))
    expect(await link("DH00000001")).toBeInTheDocument()
  })
})
