import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { createHold } from "@/features/auth/test/hold"
import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import {
  fakeProductServer,
  type FakeProductOptions,
} from "../test/fake-product-server"
import { makeProduct } from "../test/product-fixtures"
import { renderProducts, sampleCategories } from "../test/render-products"

const menu = t.products.menu
const texts = t.products.visibilityChange
const DESCRIPTION = "Dòng 1\n\nDòng 2"

async function open(options: FakeProductOptions = {}, visible = true) {
  const user = userEvent.setup()
  const fake = fakeProductServer(
    [
      makeProduct({
        id: 5,
        name: "Coca",
        description: DESCRIPTION,
        visible,
        version: 3,
        stock: { version: 9 },
      }),
    ],
    { categories: sampleCategories(), ...options }
  )
  const { router } = renderProducts()
  const row = (await screen.findByRole("link", { name: "Coca" })).closest("tr")!
  const choose = async (item: string) => {
    await user.click(screen.getByRole("button", { name: menu.trigger("Coca") }))
    await user.click(await screen.findByRole("menuitem", { name: item }))
  }
  return { user, row, choose, router, ...fake }
}

describe("Ẩn/hiện từ menu dòng — US3", () => {
  it("6. ẩn: đọc chi tiết trước, giữ nguyên mô tả, không hỏi, dòng nổi bật", async () => {
    const { choose, state, find, row } = await open()
    await choose(menu.hide)
    expect(await screen.findByText(texts.hidden("Coca"))).toBeInTheDocument()
    expect(state.gets).toEqual([5])
    expect(state.puts[0].body).toMatchObject({
      visible: false,
      description: DESCRIPTION,
      version: 3,
    })
    expect(find(5)).toMatchObject({ visible: false, description: DESCRIPTION })
    await waitFor(() =>
      expect(row).toHaveTextContent(t.products.visibility.hidden)
    )
    expect(row).toHaveAttribute("data-flash", "true")
  })

  it("hiện lại sản phẩm đang ẩn", async () => {
    const { choose, find } = await open({}, false)
    await choose(menu.show)
    expect(await screen.findByText(texts.shown("Coca"))).toBeInTheDocument()
    expect(find(5)?.visible).toBe(true)
  })

  it("bản mới nhất đã đúng ý → không gửi, chỉ báo", async () => {
    const { choose, state, find } = await open()
    find(5)!.visible = false
    await choose(menu.hide)
    expect(
      await screen.findByText(texts.alreadyHidden("Coca"))
    ).toBeInTheDocument()
    expect(state.puts).toHaveLength(0)
  })

  it("đọc chi tiết lỗi → không gửi thay đổi; Thử lại thì làm lại từ đầu", async () => {
    const { user, choose, state, find } = await open({
      onGet: (_id, n) => (n === 1 ? HttpResponse.error() : undefined),
    })
    await choose(menu.hide)
    expect(
      await screen.findByText(t.products.errors.connection)
    ).toBeInTheDocument()
    expect(state.puts).toHaveLength(0)
    await user.click(screen.getByRole("button", { name: t.common.retry }))
    await screen.findByText(texts.hidden("Coca"))
    expect(find(5)?.visible).toBe(false)
  })

  it("7. xung đột → không gửi lại, đọc bản mới và báo", async () => {
    const { choose, state, find } = await open({
      onPut: () => {
        Object.assign(find(5)!, { version: 4, price: 99000 })
        return undefined
      },
    })
    await choose(menu.hide)
    expect(await screen.findByText(texts.changed("Coca"))).toBeInTheDocument()
    expect(state.puts).toHaveLength(1)
    expect(await screen.findByText(/99\.000đ/)).toBeInTheDocument()
  })

  it("xung đột nhưng bản mới đã đúng ý → báo đã xong", async () => {
    const { choose, find } = await open({
      onPut: () => {
        Object.assign(find(5)!, { version: 4, visible: false })
        return undefined
      },
    })
    await choose(menu.hide)
    expect(
      await screen.findByText(texts.alreadyHidden("Coca"))
    ).toBeInTheDocument()
  })

  it("xung đột rồi đọc lại lỗi → báo chưa đổi được, tải lại danh sách", async () => {
    const { choose, state } = await open({
      onPut: () => problem(409, "PRODUCT_VERSION_CONFLICT"),
      onGet: (_id, n) => (n === 2 ? problem(500, "INTERNAL_ERROR") : undefined),
    })
    await choose(menu.hide)
    expect(
      await screen.findByText(t.products.errors.server)
    ).toBeInTheDocument()
    await waitFor(() => expect(state.lists.length).toBeGreaterThan(1))
    expect(state.puts).toHaveLength(1)
  })

  it("đã bị người khác xoá → báo, danh sách tải lại", async () => {
    const { choose, state } = await open()
    state.products = []
    await choose(menu.hide)
    expect(
      await screen.findByText(t.products.errors.notFound)
    ).toBeInTheDocument()
    expect(await screen.findByText(t.products.emptyTitle)).toBeInTheDocument()
  })

  it("đang đổi thì chọn lần nữa không gửi thêm", async () => {
    const hold = createHold()
    const { choose, state } = await open({
      onPut: async () => {
        await hold.wait()
        return undefined
      },
    })
    await choose(menu.hide)
    await waitFor(() => expect(state.puts).toHaveLength(1))
    await choose(menu.hide)
    hold.release()
    await screen.findByText(texts.hidden("Coca"))
    expect(state.puts).toHaveLength(1)
    expect(state.gets).toHaveLength(1)
  })

  it("Sửa → sang trang sửa, mang theo bộ lọc", async () => {
    const { choose, router } = await open()
    await choose(menu.edit)
    await screen.findByRole("heading", { level: 1, name: "Coca" })
    expect(router.state.location.pathname).toBe("/products/5")
    expect(router.state.location.state).toEqual({ listSearch: "" })
  })
})
