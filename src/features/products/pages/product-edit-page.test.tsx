import { act, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { createHold } from "@/features/auth/test/hold"
import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import { productKeys } from "../api/product-keys"
import {
  fakeProductServer,
  type FakeProductOptions,
} from "../test/fake-product-server"
import {
  button,
  categoryField,
  heading,
  textField,
  visibleSwitch,
} from "../test/form-driver"
import { makeProduct } from "../test/product-fixtures"
import { renderProducts, sampleCategories } from "../test/render-products"

const form = t.products.form
const coca = () =>
  makeProduct({
    id: 5,
    name: "Coca",
    description: "Dòng 1\nDòng 2",
    brand: "Coca-Cola",
    version: 3,
    stock: { quantity: 50, version: 8 },
  })

async function open(options: FakeProductOptions = {}, path = "/products/5") {
  const user = userEvent.setup()
  const fake = fakeProductServer([coca(), makeProduct({ id: 6 })], {
    categories: sampleCategories(),
    ...options,
  })
  const view = renderProducts(path)
  await heading("Coca")
  return { user, ...fake, ...view }
}
const retype = async (
  user: ReturnType<typeof userEvent.setup>,
  field: Parameters<typeof textField>[0],
  value: string
) => {
  await user.clear(textField(field))
  await user.type(textField(field), value)
}

describe("Sửa sản phẩm — US3", () => {
  it("1 + 2. đổi giá → gửi đủ trường kèm version thông tin, ở lại trang, lưu tiếp được", async () => {
    const { user, state, find, router } = await open()
    expect(textField("price")).toHaveValue("10.000")
    expect(textField("description")).toHaveValue("Dòng 1\nDòng 2")
    expect(screen.getByText(form.slug("product-5"))).toBeInTheDocument()
    expect(screen.getByText(form.slugHint)).toBeInTheDocument()
    expect(
      screen.queryByRole("textbox", { name: form.fieldLabels.stock })
    ).not.toBeInTheDocument()

    await retype(user, "price", "12000")
    await user.click(button(form.saveEdit))
    expect(await screen.findByText(form.saved)).toBeInTheDocument()
    expect(state.puts[0].body).toEqual({
      name: "Coca",
      categoryId: 1,
      unit: "lon",
      price: 12000,
      sku: "SP000005",
      barcode: null,
      brand: "Coca-Cola",
      description: "Dòng 1\nDòng 2",
      visible: true,
      version: 3,
    })
    expect(find(5)?.stock.quantity).toBe(50)
    expect(router.state.location.pathname).toBe("/products/5")
    await waitFor(() => expect(button(form.saveEdit)).toHaveFocus())

    await user.click(visibleSwitch())
    await user.click(button(form.saveEdit))
    await waitFor(() => expect(state.puts).toHaveLength(2))
    expect(state.puts[1].body).toMatchObject({ visible: false, version: 4 })
  })

  it("lưu xong về danh sách: giữ bộ lọc, giá mới, dòng nổi bật, không bị hỏi", async () => {
    const user = userEvent.setup()
    fakeProductServer([coca(), makeProduct({ id: 6 })], {
      categories: sampleCategories(),
    })
    const { router } = renderProducts("/products?q=coca&status=visible")
    await user.click(await screen.findByRole("link", { name: "Coca" }))
    await heading("Coca")
    await retype(user, "price", "12000")
    await user.click(button(form.saveEdit))
    await screen.findByText(form.saved)

    await user.click(screen.getByRole("link", { name: t.products.backToList }))
    const row = (await screen.findByRole("link", { name: "Coca" })).closest(
      "tr"
    )
    expect(router.state.location.search).toBe("?q=coca&status=visible")
    expect(row).toHaveAttribute("data-flash", "true")
    await waitFor(() => expect(row).toHaveTextContent("12.000đ"))
  })

  it("3. xoá trắng SKU → báo bắt buộc, không gửi", async () => {
    const { user, state } = await open()
    await user.clear(textField("sku"))
    await user.click(button(form.saveEdit))
    expect(textField("sku")).toHaveFocus()
    expect(textField("sku")).toHaveAccessibleDescription(
      expect.stringContaining(form.fieldErrors.required.sku)
    )
    expect(state.puts).toHaveLength(0)
  })

  it("4. người khác lưu trước → giữ dữ liệu đang nhập; tải bản mới thì nêu trường khác", async () => {
    const { user, state, find } = await open()
    await retype(user, "price", "12000")
    Object.assign(find(5)!, { version: 4, name: "Coca moi" })
    await user.click(button(form.saveEdit))

    expect(await screen.findByText(form.conflict)).toBeInTheDocument()
    expect(textField("price")).toHaveValue("12.000")
    expect(button(form.saveEdit)).toBeDisabled()

    await user.click(button(form.loadLatest))
    await heading("Coca moi")
    expect(textField("price")).toHaveValue("10.000")
    expect(
      screen.getByText(
        form.changedFields(
          [form.fieldLabels.name, form.fieldLabels.price].join(
            form.listSeparator
          )
        )
      )
    ).toBeInTheDocument()

    await retype(user, "price", "13000")
    await user.click(button(form.saveEdit))
    await screen.findByText(form.saved)
    expect(state.puts.at(-1)?.body).toMatchObject({ version: 4, price: 13000 })
  })

  it("tải bản mới lỗi → vẫn ở trạng thái xung đột, dữ liệu còn", async () => {
    const { user, find } = await open({
      onGet: (_id, n) => (n === 2 ? problem(500, "INTERNAL_ERROR") : undefined),
    })
    await retype(user, "price", "12000")
    find(5)!.version = 4
    await user.click(button(form.saveEdit))
    await user.click(
      await screen.findByRole("button", { name: form.loadLatest })
    )
    expect(await screen.findByText(form.loadLatestFailed)).toBeInTheDocument()
    expect(textField("price")).toHaveValue("12.000")
    await user.click(button(form.loadLatest))
    await screen.findByText(form.latestLoaded)
  })

  it("5. tồn và dữ liệu nền đổi → không đè form, vẫn lưu được", async () => {
    const { user, state, find, client } = await open()
    await retype(user, "name", "Coca lon")
    Object.assign(find(5)!.stock, { quantity: 10, version: 9 })
    await act(() => client.refetchQueries({ queryKey: productKeys.detail(5) }))
    expect(textField("name")).toHaveValue("Coca lon")
    await user.click(button(form.saveEdit))
    await screen.findByText(form.saved)
    expect(state.puts[0].body.version).toBe(3)
  })

  it("8. đã bị xoá khi lưu → báo, có lối về danh sách, không bị hỏi bỏ thay đổi", async () => {
    const { user, state, router } = await open()
    await retype(user, "price", "12000")
    state.products = []
    await user.click(button(form.saveEdit))
    expect(await screen.findByRole("alert")).toHaveTextContent(
      t.products.errors.notFound
    )
    await user.click(screen.getByRole("link", { name: t.products.backToList }))
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/products")
    )
  })

  it("mở sản phẩm không còn → đã bị xoá; id sai → không tìm thấy, không gọi API", async () => {
    const { state } = fakeProductServer([], { categories: sampleCategories() })
    const { router } = renderProducts("/products/99")
    expect(await screen.findByRole("alert")).toHaveTextContent(
      t.products.errors.notFound
    )
    await act(() => router.navigate("/products/abc"))
    await heading(t.notFound.title)
    expect(state.gets).toEqual([99])
  })

  it("tải lỗi → khối lỗi, không có form; Thử lại thì mở", async () => {
    const user = userEvent.setup()
    fakeProductServer([coca()], {
      categories: sampleCategories(),
      onGet: (_id, n) =>
        n === 1 ? problem(500, "INTERNAL_ERROR", "trace-get") : undefined,
    })
    renderProducts("/products/5")
    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(t.common.traceId("trace-get"))
    expect(screen.queryByRole("form")).not.toBeInTheDocument()
    await user.click(
      within(alert).getByRole("button", { name: t.common.retry })
    )
    await heading("Coca")
  })

  it("danh mục của sản phẩm không có trong cây → vẫn hiện tên và giữ khi lưu", async () => {
    const user = userEvent.setup()
    const { state } = fakeProductServer(
      [makeProduct({ id: 5, categoryId: 77, categoryName: "Hang cu" })],
      { categories: sampleCategories() }
    )
    renderProducts("/products/5")
    await heading("Product 5")
    expect(categoryField()).toHaveDisplayValue("Hang cu")
    await user.click(button(form.saveEdit))
    await waitFor(() => expect(state.puts).toHaveLength(1))
    expect(state.puts[0].body.categoryId).toBe(77)
  })

  it("đang lưu thì không gửi lần hai", async () => {
    const hold = createHold()
    const { user, state } = await open({
      onPut: async () => {
        await hold.wait()
        return undefined
      },
    })
    await retype(user, "price", "12000")
    await user.dblClick(button(form.saveEdit))
    expect(button(form.saving)).toBeDisabled()
    hold.release()
    await screen.findByText(form.saved)
    expect(state.puts).toHaveLength(1)
  })
})
