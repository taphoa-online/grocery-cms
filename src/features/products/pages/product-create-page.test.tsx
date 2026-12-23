import { act, screen, waitFor, within } from "@testing-library/react"
import userEvent, { type UserEvent } from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { createHold } from "@/features/auth/test/hold"
import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"
import { server } from "@/test/msw-server"

import {
  fakeProductServer,
  PRODUCTS_URL,
  type FakeProductOptions,
} from "../test/fake-product-server"
import { button, categoryField, heading, textField } from "../test/form-driver"
import { makeProduct } from "../test/product-fixtures"
import { renderProducts, sampleCategories } from "../test/render-products"

const form = t.products.form
const errors = form.fieldErrors

async function open(
  options: FakeProductOptions = {},
  existing = [makeProduct({ id: 1, name: "Pepsi", sku: "PEP1" })]
) {
  const user = userEvent.setup()
  const fake = fakeProductServer(existing, {
    categories: sampleCategories(),
    ...options,
  })
  const view = renderProducts("/products/new")
  await screen.findByRole("form")
  return { user, ...fake, ...view }
}

async function fillRequired(user: UserEvent) {
  await user.type(textField("name"), "Coca-Cola lon 330ml")
  await user.selectOptions(categoryField(), "1")
  await user.type(textField("unit"), "lon")
  await user.type(textField("price"), "10000")
}
const save = (user: UserEvent) => user.click(button(form.saveCreate))

describe("Thêm sản phẩm — US2", () => {
  it("1. chỉ ô bắt buộc + tồn → tạo, sang trang sửa, nút quay lại không mở lại form", async () => {
    const { user, state, router } = await open()
    await fillRequired(user)
    await user.type(textField("stock"), "50")
    await save(user)

    expect(await screen.findByText(t.products.added)).toBeInTheDocument()
    await heading("Coca-Cola lon 330ml")
    expect(router.state.location.pathname).toBe("/products/1000")
    expect(state.posts).toEqual([
      {
        name: "Coca-Cola lon 330ml",
        categoryId: 1,
        unit: "lon",
        price: 10000,
        stock: 50,
        sku: null,
        barcode: null,
        description: null,
        brand: null,
        visible: true,
      },
    ])
    // SKU máy chủ sinh; trang sửa đọc lại từ máy chủ chứ không dùng bản vừa đặt vào cache.
    expect(textField("sku")).toHaveValue("SP001000")
    expect(state.gets).toEqual([1000])
    expect(router.state.historyAction).toBe("REPLACE")
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })

  it("2. để trống → không gửi, từng ô báo lỗi, ô đầu nhận focus", async () => {
    const { user, state } = await open()
    await save(user)

    for (const field of ["name", "unit", "price"] as const) {
      expect(textField(field)).toHaveAccessibleDescription(
        expect.stringContaining(errors.required[field])
      )
      expect(textField(field)).toBeInvalid()
    }
    expect(categoryField()).toHaveAccessibleDescription(
      errors.required.categoryId
    )
    expect(textField("name")).toHaveFocus()
    expect(state.posts).toHaveLength(0)
  })

  it.each([
    ["0", errors.min("1đ")],
    ["-5", errors.invalidFormat.price],
    ["10.5", errors.invalidFormat.price],
    ["1000000001", errors.max("1.000.000.000đ")],
  ])("3. giá %s → ô giá báo lỗi, không gửi", async (price, message) => {
    const { user, state } = await open()
    await fillRequired(user)
    await user.clear(textField("price"))
    await user.type(textField("price"), price)
    await save(user)
    expect(textField("price")).toHaveAccessibleDescription(message)
    expect(textField("price")).toHaveFocus()
    expect(state.posts).toHaveLength(0)
  })

  it("dán giá có dấu phân cách và đơn vị → hiểu đúng, rời ô thì viết lại", async () => {
    const { user, state } = await open()
    await fillRequired(user)
    await user.clear(textField("price"))
    await user.click(textField("price"))
    await user.paste("1,250,000 đ")
    await user.tab()
    expect(textField("price")).toHaveValue("1.250.000")
    await save(user)
    await waitFor(() => expect(state.posts).toHaveLength(1))
    expect(state.posts[0].price).toBe(1250000)
  })

  it("4. trùng tên, SKU, mã vạch → đúng ô báo lỗi và nhận focus, dữ liệu còn nguyên", async () => {
    const { user, state } = await open({}, [
      makeProduct({ id: 1, name: "Pepsi", sku: "PEP1", barcode: "12345678" }),
    ])
    await fillRequired(user)
    await user.clear(textField("name"))
    await user.type(textField("name"), "pepsi")
    await user.type(textField("sku"), "pep1")
    await user.type(textField("barcode"), "12345678")

    await save(user)
    await waitFor(() => expect(textField("name")).toHaveFocus())
    expect(textField("name")).toHaveAccessibleDescription(
      expect.stringContaining(errors.duplicated.name as string)
    )
    expect(textField("price")).toHaveValue("10.000")

    await user.type(textField("name"), " 2")
    expect(textField("name")).toBeValid()
    await save(user)
    await waitFor(() => expect(textField("sku")).toHaveFocus())
    expect(textField("sku")).toHaveValue("PEP1")

    await user.type(textField("sku"), "X")
    await save(user)
    await waitFor(() => expect(textField("barcode")).toHaveFocus())
    expect(state.posts).toHaveLength(3)
  })

  it("5. danh mục vừa bị xoá → ô danh mục báo, bỏ lựa chọn, tải lại danh sách chọn", async () => {
    const { user, state } = await open({
      onPost: () => problem(422, "PRODUCT_CATEGORY_NOT_FOUND"),
    })
    await fillRequired(user)
    await save(user)
    await waitFor(() => expect(categoryField()).toHaveFocus())
    expect(categoryField()).toHaveAccessibleDescription(errors.categoryNotFound)
    expect(categoryField()).toHaveValue("")
    await waitFor(() => expect(state.categoryGets).toBe(2))
  })

  it("6. chưa có danh mục → hướng dẫn tạo danh mục trước", async () => {
    fakeProductServer([])
    renderProducts("/products/new")
    expect(
      await screen.findByText(t.products.noCategory.title)
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: t.products.noCategory.action })
    ).toHaveAttribute("href", "/categories")
    expect(screen.queryByRole("form")).not.toBeInTheDocument()
  })

  it("không tải được danh mục → khối lỗi, Thử lại thì có form", async () => {
    const user = userEvent.setup()
    fakeProductServer([], {
      categories: sampleCategories(),
      onCategories: (n) =>
        n === 1 ? problem(500, "INTERNAL_ERROR", "trace-cat") : undefined,
    })
    renderProducts("/products/new")
    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(form.categoriesFailed)
    expect(alert).toHaveTextContent(t.common.traceId("trace-cat"))
    await user.click(
      within(alert).getByRole("button", { name: t.common.retry })
    )
    expect(await screen.findByRole("form")).toBeInTheDocument()
  })

  it("7. đang lưu → khoá form, bấm đúp chỉ gửi một lần", async () => {
    const hold = createHold()
    const { user, state } = await open({
      onPost: async () => {
        await hold.wait()
        return undefined
      },
    })
    await fillRequired(user)
    await user.dblClick(button(form.saveCreate))
    const saving = await screen.findByRole("button", { name: form.saving })
    expect(saving).toBeDisabled()
    expect(textField("name")).toBeDisabled()
    await user.type(textField("price"), "{Enter}")
    hold.release()
    await heading("Coca-Cola lon 330ml")
    expect(state.posts).toHaveLength(1)
  })

  it("8. nhập dở rồi rời trang → hỏi; ở lại thì còn dữ liệu, bỏ thì đi", async () => {
    const { user, router } = await open()
    await user.type(textField("name"), "Coca")
    await user.click(screen.getByRole("link", { name: t.nav.categories }))

    const dialog = await screen.findByRole("alertdialog")
    await user.click(
      within(dialog).getByRole("button", { name: t.common.discard.keep })
    )
    expect(textField("name")).toHaveValue("Coca")

    await user.click(screen.getByRole("link", { name: t.common.cancel }))
    await user.click(
      await screen.findByRole("button", { name: t.common.discard.confirm })
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/products")
    )
  })

  it("mất kết nối khi tạo → không khẳng định chưa tạo; Thử lại gửi lại", async () => {
    const { user, state } = await open({
      onPost: (_body, n) => (n === 1 ? HttpResponse.error() : undefined),
    })
    await fillRequired(user)
    await save(user)
    expect(
      await screen.findByText(t.products.errors.createUncertain)
    ).toBeInTheDocument()
    expect(textField("name")).toHaveValue("Coca-Cola lon 330ml")
    await user.click(screen.getByRole("button", { name: t.common.retry }))
    await heading("Coca-Cola lon 330ml")
    expect(state.posts).toHaveLength(2)
  })

  it("hết phiên khi form đang dở → về trang đăng nhập, không bị hộp hỏi chặn lại", async () => {
    const { user, auth } = await open()
    await fillRequired(user)
    server.use(
      http.post(PRODUCTS_URL, () =>
        HttpResponse.json({ code: "AUTH_TOKEN_EXPIRED" }, { status: 401 })
      )
    )
    act(() => auth.expireSession())
    await save(user)
    expect(
      await screen.findByText(t.auth.notices.sessionExpired)
    ).toBeInTheDocument()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })
})
