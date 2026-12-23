import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { MAIN_CONTENT_ID } from "@/components/layout/app-shell"
import { t } from "@/locales"

import { makeCategory, makeRoot } from "../test/category-fixtures"
import {
  fakeCategoryServer,
  problem,
  renderCategoriesPage,
} from "../test/render-page"

const m = t.categories.menu
const d = t.categories.remove

const seed = () => [
  makeRoot({ id: 1, name: "Đồ uống" }, [
    { id: 11, name: "Nước ngọt" },
    { id: 12, name: "Bia" },
  ]),
  makeRoot({ id: 2, name: "Gia vị" }),
]

async function openDelete(
  user: ReturnType<typeof userEvent.setup>,
  name: string
) {
  await user.click(await screen.findByRole("button", { name: m.trigger(name) }))
  await user.click(screen.getByRole("menuitem", { name: m.remove }))
  return screen.findByRole("alertdialog", { name: d.confirmTitle(name) })
}

const rowButton = (name: string) =>
  screen.queryByRole("button", { name: m.trigger(name), hidden: true })

describe("Xoá danh mục — US6", () => {
  it("1. hộp xác nhận nói rõ xoá vĩnh viễn, focus mặc định ở Huỷ; Huỷ thì không gửi", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    const dialog = await openDelete(user, "Bia")

    expect(dialog).toHaveAccessibleDescription(d.confirmDescription)
    expect(
      within(dialog).getByRole("button", { name: t.common.cancel })
    ).toHaveFocus()
    await user.click(
      within(dialog).getByRole("button", { name: t.common.cancel })
    )
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    expect(api.deletes).toEqual([])
  })

  it("2. xác nhận: dòng biến khỏi cây, toast Đã xoá danh mục", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    const dialog = await openDelete(user, "Bia")
    await user.click(within(dialog).getByRole("button", { name: d.confirm }))

    expect(await screen.findByText(d.deleted)).toBeInTheDocument()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    expect(api.deletes).toEqual([12])
    expect(rowButton("Bia")).not.toBeInTheDocument()
    expect(rowButton("Nước ngọt")).toBeInTheDocument()
  })

  it("xoá xong: focus về vùng nội dung chính (nút ⋯ của dòng đã không còn)", async () => {
    const user = userEvent.setup()
    fakeCategoryServer(seed())
    // Trang thật nằm trong <main> của AppShell; dựng một vùng tương tự để nhận focus.
    const main = document.createElement("main")
    main.id = MAIN_CONTENT_ID
    main.tabIndex = -1
    document.body.append(main)
    renderCategoriesPage()

    const dialog = await openDelete(user, "Bia")
    await user.click(within(dialog).getByRole("button", { name: d.confirm }))

    await waitFor(() => expect(main).toHaveFocus())
    main.remove()
  })

  it("3. gốc còn con: mục Xoá khoá kèm lý do", async () => {
    const user = userEvent.setup()
    fakeCategoryServer(seed())
    renderCategoriesPage()

    await user.click(
      await screen.findByRole("button", { name: m.trigger("Đồ uống") })
    )
    const item = screen.getByRole("menuitem", { name: m.remove })
    expect(item).toHaveAttribute("aria-disabled", "true")
    expect(item).toHaveAccessibleDescription(
      t.categories.disabledReasons.hasChildren
    )
  })

  it("4. người khác vừa thêm con: banner trong hộp, nút xoá khoá, không xoá gì, cây tải lại", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    const dialog = await openDelete(user, "Gia vị")
    api.tree[1].children.push(
      makeCategory({ id: 21, parentId: 2, name: "Muối" })
    )
    await user.click(within(dialog).getByRole("button", { name: d.confirm }))

    const alert = await within(dialog).findByRole("alert")
    expect(alert).toHaveTextContent(t.categories.errors.inUse)
    expect(alert).toHaveTextContent(t.common.traceId("trace-in-use"))
    expect(
      within(dialog).getByRole("button", { name: d.confirm })
    ).toBeDisabled()
    await waitFor(() => expect(api.gets).toBe(2))
    expect(rowButton("Gia vị")).toBeInTheDocument()
  })

  it("gốc không có con nhưng còn sản phẩm: câu báo nhắc cả sản phẩm, không chỉ danh mục con", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed(), {
      onDelete: () => problem(409, "CATEGORY_IN_USE", "trace-products"),
    })
    renderCategoriesPage()

    const dialog = await openDelete(user, "Gia vị")
    await user.click(within(dialog).getByRole("button", { name: d.confirm }))

    const alert = await within(dialog).findByRole("alert")
    expect(alert).toHaveTextContent(/danh mục con hoặc sản phẩm/)
    expect(alert).toHaveTextContent(t.common.traceId("trace-products"))
    expect(api.tree.map((c) => c.name)).toContain("Gia vị")
  })

  it("5. đã bị người khác xoá: đóng hộp, báo đã bị xoá, cây tải lại", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    const dialog = await openDelete(user, "Gia vị")
    api.tree.splice(1, 1)
    await user.click(within(dialog).getByRole("button", { name: d.confirm }))

    expect(
      await screen.findByText(t.categories.errors.notFound)
    ).toBeInTheDocument()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    await waitFor(() => expect(rowButton("Gia vị")).not.toBeInTheDocument())
  })

  it("mất mạng: hộp vẫn mở, toast có Thử lại; bấm Thử lại thì xoá được", async () => {
    const user = userEvent.setup()
    let offline = true
    const api = fakeCategoryServer(seed(), {
      onDelete: () => (offline ? HttpResponse.error() : undefined),
    })
    renderCategoriesPage()

    const dialog = await openDelete(user, "Bia")
    await user.click(within(dialog).getByRole("button", { name: d.confirm }))

    expect(
      await screen.findByText(t.categories.errors.connection)
    ).toBeInTheDocument()
    expect(dialog).toBeInTheDocument()

    offline = false
    await user.click(screen.getByRole("button", { name: t.common.retry }))

    expect(await screen.findByText(d.deleted)).toBeInTheDocument()
    expect(api.deletes).toEqual([12, 12])
    expect(rowButton("Bia")).not.toBeInTheDocument()
  })
})
