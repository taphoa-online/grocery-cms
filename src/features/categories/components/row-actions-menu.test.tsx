import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import { makeRoot } from "../test/category-fixtures"
import {
  fakeCategoryServer,
  locate,
  renderCategoriesPage,
} from "../test/render-page"

const v = t.categories.visibilityChange
const m = t.categories.menu

const seed = () => [
  makeRoot({ id: 1, name: "Đồ uống", version: 3 }, [
    { id: 11, name: "Nước ngọt" },
    { id: 12, name: "Bia", version: 2 },
    { id: 13, name: "Sữa" },
  ]),
  makeRoot({ id: 2, name: "Gia vị" }),
  makeRoot({ id: 3, name: "Bánh kẹo" }, [
    { id: 31, name: "Kẹo", visible: false },
  ]),
]

async function chooseFromMenu(
  user: ReturnType<typeof userEvent.setup>,
  rowName: string,
  item: string
) {
  await user.click(
    await screen.findByRole("button", { name: m.trigger(rowName) })
  )
  await user.click(screen.getByRole("menuitem", { name: item }))
}

const badgeOf = (name: string) =>
  within(
    screen.getAllByText(name)[0].closest("tr") as HTMLElement
  ).getAllByText(
    new RegExp(Object.values(t.categories.visibility).join("|"))
  )[0]

describe("Ẩn / hiện — US4", () => {
  it("1. ẩn danh mục con: không hỏi, gửi đủ trường + version, đổi nhãn, toast", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await chooseFromMenu(user, "Bia", m.hide)

    expect(await screen.findByText(v.hidden("Bia"))).toBeInTheDocument()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    expect(api.puts).toEqual([
      {
        id: 12,
        body: {
          name: "Bia",
          description: null,
          parentId: 1,
          visible: false,
          version: 2,
        },
      },
    ])
    await waitFor(() =>
      expect(badgeOf("Bia")).toHaveTextContent(t.categories.visibility.hidden)
    )
  })

  it("2. ẩn gốc còn 3 con đang hiện: hỏi xác nhận; Huỷ không gửi; Ẩn danh mục thì con thành Ẩn theo danh mục cha", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await chooseFromMenu(user, "Đồ uống", m.hide)
    let dialog = await screen.findByRole("alertdialog", {
      name: v.confirmTitle("Đồ uống"),
    })
    expect(dialog).toHaveTextContent(v.confirmDescription(3))
    expect(
      within(dialog).getByRole("button", { name: t.common.cancel })
    ).toHaveFocus()
    await user.click(
      within(dialog).getByRole("button", { name: t.common.cancel })
    )
    expect(api.puts).toHaveLength(0)

    await chooseFromMenu(user, "Đồ uống", m.hide)
    dialog = await screen.findByRole("alertdialog")
    await user.click(within(dialog).getByRole("button", { name: v.confirm }))

    expect(await screen.findByText(v.hidden("Đồ uống"))).toBeInTheDocument()
    expect(api.puts).toHaveLength(1)
    await waitFor(() =>
      expect(badgeOf("Nước ngọt")).toHaveTextContent(
        t.categories.visibility["hidden-by-parent"]
      )
    )
  })

  it.each([
    ["gốc không có con", "Gia vị"],
    ["mọi con đều đang ẩn", "Bánh kẹo"],
  ])("3. %s → không hỏi", async (_label, name) => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await chooseFromMenu(user, name, m.hide)
    expect(await screen.findByText(v.hidden(name))).toBeInTheDocument()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    expect(api.puts).toHaveLength(1)
  })

  it("4. hiện lại gốc: con tự ẩn vẫn ẩn, con tự hiện thành Đang hiển thị", async () => {
    const user = userEvent.setup()
    const tree = seed()
    tree[0].visible = false
    tree[0].children[1].visible = false // Bia tự ẩn
    fakeCategoryServer(tree)
    renderCategoriesPage()

    await waitFor(() =>
      expect(badgeOf("Sữa")).toHaveTextContent(
        t.categories.visibility["hidden-by-parent"]
      )
    )
    await chooseFromMenu(user, "Đồ uống", m.show)

    expect(await screen.findByText(v.shown("Đồ uống"))).toBeInTheDocument()
    await waitFor(() =>
      expect(badgeOf("Sữa")).toHaveTextContent(t.categories.visibility.visible)
    )
    expect(badgeOf("Bia")).toHaveTextContent(t.categories.visibility.hidden)
  })

  it("5. người khác vừa sửa Bia (vẫn hiện) → 409: không gửi lại, báo đã bị thay đổi, tải lại cây, dòng nháy", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()
    await screen.findByRole("table")

    const bia = locate(api.tree, 12)!.node
    bia.name = "Bia lon"
    bia.version = 3
    const gets = api.gets

    await chooseFromMenu(user, "Bia", m.hide)

    expect(await screen.findByText(v.changed("Bia"))).toBeInTheDocument()
    expect(api.puts).toHaveLength(1)
    expect(api.gets).toBeGreaterThan(gets)
    const row = (await screen.findByText("Bia lon")).closest("tr")
    expect(row).toHaveAttribute("data-flash", "true")
    expect(badgeOf("Bia lon")).toHaveTextContent(
      t.categories.visibility.visible
    )
  })

  it("6. người khác vừa ẩn Bia → 409 → báo Bia đã được ẩn, không phải làm lại", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()
    await screen.findByRole("table")

    const bia = locate(api.tree, 12)!.node
    bia.visible = false
    bia.version = 3

    await chooseFromMenu(user, "Bia", m.hide)

    expect(await screen.findByText(v.alreadyHidden("Bia"))).toBeInTheDocument()
    expect(api.puts).toHaveLength(1)
    await waitFor(() =>
      expect(badgeOf("Bia")).toHaveTextContent(t.categories.visibility.hidden)
    )
  })

  it("danh mục đã bị người khác xoá → 404 → báo đã bị xoá, tải lại cây", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()
    await screen.findByRole("table")

    const gets = api.gets
    const level = locate(api.tree, 12)!.level
    level.splice(1, 1)
    await chooseFromMenu(user, "Bia", m.hide)

    expect(
      await screen.findByText(t.categories.errors.notFound)
    ).toBeInTheDocument()
    await waitFor(() => expect(api.gets).toBeGreaterThan(gets))
  })

  it("khung sửa: tắt Hiển thị của gốc còn con đang hiện → hỏi trước khi lưu", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await user.click(await screen.findByRole("button", { name: "Đồ uống" }))
    await screen.findByRole("dialog", { name: t.categories.form.titleEdit })
    await user.click(
      screen.getByRole("switch", { name: t.categories.form.visible })
    )
    await user.click(
      screen.getByRole("button", { name: t.categories.form.saveEdit })
    )

    const dialog = await screen.findByRole("alertdialog", {
      name: v.confirmTitle("Đồ uống"),
    })
    expect(api.puts).toHaveLength(0)
    await user.click(within(dialog).getByRole("button", { name: v.confirm }))
    expect(await screen.findByText(t.categories.form.saved)).toBeInTheDocument()
    expect(api.puts[0].body).toMatchObject({ visible: false })
  })
})
