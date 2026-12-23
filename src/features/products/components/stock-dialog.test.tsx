import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import {
  fakeProductServer,
  type FakeProductOptions,
} from "../test/fake-product-server"
import { textField } from "../test/form-driver"
import { makeProduct } from "../test/product-fixtures"
import { renderProducts, sampleCategories } from "../test/render-products"

const texts = t.products.stock
const errors = t.products.form.fieldErrors

function start(path: string, options: FakeProductOptions = {}) {
  const user = userEvent.setup()
  const fake = fakeProductServer(
    [
      makeProduct({
        id: 5,
        name: "Coca",
        version: 3,
        stock: { quantity: 50, version: 8 },
      }),
    ],
    { categories: sampleCategories(), ...options }
  )
  renderProducts(path)
  return { user, ...fake }
}
const input = () => screen.getByRole("textbox", { name: /Số tồn mới/ })
const save = () => screen.getByRole("button", { name: texts.save })

async function openFromList(options?: FakeProductOptions) {
  const opened = start("/products", options)
  await opened.user.click(
    await screen.findByRole("button", { name: t.products.menu.trigger("Coca") })
  )
  await opened.user.click(
    await screen.findByRole("menuitem", { name: texts.title })
  )
  await screen.findByRole("dialog", { name: texts.title })
  return opened
}
async function openFromEditPage(options?: FakeProductOptions) {
  const opened = start("/products/5", options)
  const open = async () => {
    await opened.user.click(
      await screen.findByRole("button", { name: texts.title })
    )
    await screen.findByRole("dialog", { name: texts.title })
  }
  return { ...opened, open }
}

describe("Chỉnh tồn kho — US4", () => {
  it("1 + 2. từ menu dòng: thấy số hiện tại, lưu số mới bằng version tồn kho, bảng đổi", async () => {
    const { user, state } = await openFromList()
    expect(screen.getByText(texts.current("50", "lon"))).toBeInTheDocument()
    expect(input()).toHaveFocus()
    expect(input()).toHaveAccessibleDescription(texts.hint)

    await user.type(input(), "1.080{Enter}")
    expect(await screen.findByText(texts.saved)).toBeInTheDocument()
    expect(state.stocks).toEqual([
      { id: 5, body: { quantity: 1080, version: 8 } },
    ])
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    const row = screen.getByRole("link", { name: "Coca" }).closest("tr")
    await waitFor(() => expect(row).toHaveTextContent("1.080"))
  })

  it.each([
    ["-1", errors.invalidFormat.quantity],
    ["2.5", errors.invalidFormat.quantity],
    ["1000001", errors.max("1.000.000")],
    ["", errors.required.quantity],
  ])("3. nhập %j → ô báo lỗi, không gửi", async (value, message) => {
    const { user, state } = await openFromList()
    if (value) await user.type(input(), value)
    await user.click(save())
    expect(input()).toHaveAccessibleDescription(
      expect.stringContaining(message as string)
    )
    expect(state.stocks).toHaveLength(0)
  })

  it("4. số vừa đổi ở nơi khác → hiện số mới, giữ số đang nhập, bấm lưu lần nữa mới ghi", async () => {
    const { user, state, find } = await openFromList()
    Object.assign(find(5)!.stock, { quantity: 45, version: 9 })
    await user.type(input(), "80")
    await user.click(save())

    expect(await screen.findByText(texts.changed("45"))).toBeInTheDocument()
    expect(screen.getByText(texts.current("45", "lon"))).toBeInTheDocument()
    expect(input()).toHaveValue("80")
    await waitFor(() => expect(input()).toHaveFocus())
    expect(find(5)?.stock.quantity).toBe(45)
    expect(state.stocks).toHaveLength(1)

    await user.click(save())
    await screen.findByText(texts.saved)
    expect(state.stocks[1].body).toEqual({ quantity: 80, version: 9 })
  })

  it("đọc số mới lỗi → giữ số đang nhập, khoá lưu, thử đọc lại được", async () => {
    const { user, find } = await openFromList({
      onGet: (_id, n) =>
        n === 1 ? problem(500, "INTERNAL_ERROR", "trace-read") : undefined,
    })
    Object.assign(find(5)!.stock, { quantity: 45, version: 9 })
    await user.type(input(), "80")
    await user.click(save())
    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(texts.readFailed)
    expect(alert).toHaveTextContent(t.common.traceId("trace-read"))
    expect(input()).toHaveValue("80")
    expect(save()).toBeDisabled()

    await user.click(
      within(alert).getByRole("button", { name: t.common.retry })
    )
    expect(await screen.findByText(texts.changed("45"))).toBeInTheDocument()
    expect(save()).toBeEnabled()
  })

  it("5. đang sửa dở thông tin → chỉnh tồn xong vẫn còn, lưu thông tin không xung đột", async () => {
    const { user, state, open } = await openFromEditPage()
    await open()
    await user.keyboard("{Escape}")
    await user.type(textField("name"), " lon")
    await open()
    await user.type(input(), "80{Enter}")
    await screen.findByText(texts.saved)

    expect(textField("name")).toHaveValue("Coca lon")
    expect(
      screen.getByText(t.products.quantityWithUnit("80", "lon"))
    ).toBeInTheDocument()
    // Enter trong hộp tồn kho không được lưu luôn form ngoài.
    expect(state.puts).toHaveLength(0)

    await user.click(
      screen.getByRole("button", { name: t.products.form.saveEdit })
    )
    await screen.findByText(t.products.form.saved)
    expect(state.puts[0].body).toMatchObject({ name: "Coca lon", version: 3 })
    // Lưu thông tin xong số tồn vẫn là số mới.
    expect(
      screen.getByText(t.products.quantityWithUnit("80", "lon"))
    ).toBeInTheDocument()
  })

  it("6. nhập 0 → Hết hàng, vẫn hiển thị với khách", async () => {
    const { user, find } = await openFromList()
    await user.type(input(), "0")
    await user.click(save())
    expect(await screen.findByText(t.products.outOfStock)).toBeInTheDocument()
    expect(find(5)?.visible).toBe(true)
  })

  it("sản phẩm đã bị xoá → từ danh sách: đóng hộp, báo; từ trang sửa: cả trang báo", async () => {
    const { user, state } = await openFromList()
    state.products = []
    await user.type(input(), "80{Enter}")
    expect(
      await screen.findByText(t.products.errors.notFound)
    ).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("sản phẩm đã bị xoá khi đang ở trang sửa", async () => {
    const { user, state, open } = await openFromEditPage()
    await open()
    state.products = []
    await user.type(input(), "80{Enter}")
    expect(await screen.findByRole("alert")).toHaveTextContent(
      t.products.errors.notFound
    )
    expect(screen.queryByRole("form")).not.toBeInTheDocument()
  })

  it("mất kết nối → toast có Thử lại, hộp còn mở, bấm toast không đóng hộp", async () => {
    const { user, state } = await openFromList({
      onStock: (_id, _body, n) => (n === 1 ? HttpResponse.error() : undefined),
    })
    await user.type(input(), "80{Enter}")
    await screen.findByText(t.products.errors.connection)
    expect(input()).toHaveValue("80")
    await user.click(
      screen.getByRole("button", { name: t.common.retry, hidden: true })
    )
    await screen.findByText(texts.saved)
    expect(state.stocks).toHaveLength(2)
  })
})
