import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import {
  fakeProductServer,
  type FakeProductOptions,
} from "../test/fake-product-server"
import { makeImage, makeProduct } from "../test/product-fixtures"
import { renderProducts } from "../test/render-products"

const texts = t.products.remove

async function openDialog(
  name: string,
  products = [
    makeProduct({
      id: 5,
      name: "Coca",
      images: [makeImage(1), makeImage(2, 1), makeImage(3, 2)],
    }),
    makeProduct({ id: 6 }),
  ],
  options: FakeProductOptions = {},
  path = "/products"
) {
  const user = userEvent.setup()
  const fake = fakeProductServer(products, options)
  const { router } = renderProducts(path)
  await user.click(
    await screen.findByRole("button", { name: t.products.menu.trigger(name) })
  )
  await user.click(
    await screen.findByRole("menuitem", { name: t.products.menu.remove })
  )
  const dialog = await screen.findByRole("alertdialog")
  return { user, dialog, router, ...fake }
}
const confirmButton = () => screen.getByRole("button", { name: texts.confirm })

describe("Xoá sản phẩm — US6", () => {
  it("1. nêu tên, số ảnh, số tồn, gợi ý ẩn; focus ở Huỷ; Huỷ thì không xoá", async () => {
    const { user, dialog, state } = await openDialog("Coca")
    expect(dialog).toHaveAccessibleName(texts.confirmTitle("Coca"))
    expect(dialog).toHaveTextContent(texts.permanent(3))
    expect(dialog).toHaveTextContent(texts.stockLeft("50 lon"))
    expect(dialog).toHaveTextContent(texts.hideInstead)
    const cancel = screen.getByRole("button", { name: t.common.cancel })
    expect(cancel).toHaveFocus()
    await user.click(cancel)
    expect(state.deletes).toHaveLength(0)
  })

  it("không ảnh, hết hàng, đang ẩn → bỏ các câu không đúng", async () => {
    const { dialog } = await openDialog("Coca", [
      makeProduct({
        id: 5,
        name: "Coca",
        visible: false,
        stock: { quantity: 0 },
      }),
    ])
    expect(dialog).toHaveTextContent(texts.permanent(0))
    expect(dialog).not.toHaveTextContent(texts.hideInstead)
    expect(dialog).not.toHaveTextContent(/trong kho/)
  })

  it("2. xác nhận → dòng biến mất, có thông báo, focus về nội dung", async () => {
    const { user, state } = await openDialog("Coca")
    await user.click(confirmButton())
    expect(await screen.findByText(texts.deleted)).toBeInTheDocument()
    expect(state.deletes).toEqual([5])
    expect(screen.queryByRole("link", { name: "Coca" })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus())
  })

  it("3. xoá sản phẩm duy nhất của trang cuối → về trang cuối còn dữ liệu", async () => {
    const products = Array.from({ length: 21 }, (_, i) =>
      makeProduct({ id: i + 1 })
    )
    const { user, router } = await openDialog(
      "Product 21",
      products,
      {},
      "/products?page=2"
    )
    await user.click(confirmButton())
    expect(
      await screen.findByRole("link", { name: "Product 20" })
    ).toBeInTheDocument()
    expect(router.state.location.search).toBe("")
  })

  it("4. đã bị người khác xoá → báo, tải lại danh sách", async () => {
    const { user, state } = await openDialog("Coca")
    state.products = state.products.filter((p) => p.id !== 5)
    await user.click(confirmButton())
    expect(
      await screen.findByText(t.products.errors.notFound)
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: "Coca" })
      ).not.toBeInTheDocument()
    )
  })

  it("mất kết nối → hộp còn mở, Thử lại xoá được", async () => {
    let first = true
    const { user, state } = await openDialog("Coca", undefined, {
      onDelete: () => {
        if (!first) return undefined
        first = false
        return HttpResponse.error()
      },
    })
    await user.click(confirmButton())
    await screen.findByText(t.products.errors.connection)
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    await user.click(
      screen.getByRole("button", { name: t.common.retry, hidden: true })
    )
    await screen.findByText(texts.deleted)
    expect(state.deletes).toEqual([5, 5])
  })

  it.each([
    { visible: true, message: t.products.errors.inUse },
    { visible: false, message: t.products.errors.inUseHidden },
  ])(
    "đã có trong đơn hàng (visible=$visible) → banner, khoá nút xoá, không Thử lại",
    async ({ visible, message }) => {
      const { user, dialog, state } = await openDialog(
        "Coca",
        [makeProduct({ id: 5, name: "Coca", visible })],
        { onDelete: () => problem(409, "PRODUCT_IN_USE", "trace-in-use") }
      )
      await user.click(confirmButton())
      expect(await screen.findByText(message)).toBeInTheDocument()
      expect(dialog).toHaveTextContent("trace-in-use")
      expect(dialog).not.toHaveTextContent(texts.hideInstead)
      expect(confirmButton()).toBeDisabled()
      expect(
        screen.queryByRole("button", { name: t.common.retry, hidden: true })
      ).not.toBeInTheDocument()
      expect(state.deletes).toEqual([5])

      await user.click(screen.getByRole("button", { name: t.common.cancel }))
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
      expect(screen.getByRole("link", { name: "Coca" })).toBeInTheDocument()
    }
  )
})
