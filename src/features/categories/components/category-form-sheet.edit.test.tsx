import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import { categoryKeys } from "../api/category-keys"
import { makeRoot } from "../test/category-fixtures"
import {
  fakeCategoryServer,
  locate,
  problem,
  renderCategoriesPage,
} from "../test/render-page"

const f = t.categories.form

const seed = () => [
  makeRoot(
    {
      id: 1,
      name: "Đồ uống",
      slug: "do-uong",
      description: "Giải khát",
      version: 4,
    },
    [
      { id: 11, name: "Nước ngọt" },
      { id: 12, name: "Bia", slug: "bia", version: 2 },
      { id: 13, name: "Sữa" },
    ]
  ),
  makeRoot({ id: 2, name: "Đồ có cồn" }, [{ id: 21, name: "Rượu" }]),
  makeRoot({ id: 3, name: "Bánh kẹo", slug: "banh-keo", version: 1 }),
]

const editSheet = () => screen.findByRole("dialog", { name: f.titleEdit })
const nameInput = () => screen.getByRole("textbox", { name: f.name })
const descriptionInput = () =>
  screen.getByRole("textbox", { name: f.descriptionField })
const parentSelect = () => screen.getByRole("combobox", { name: f.parent })
const saveButton = () => screen.getByRole("button", { name: f.saveEdit })

async function openEdit(
  user: ReturnType<typeof userEvent.setup>,
  name: string
) {
  await user.click(await screen.findByRole("button", { name }))
  return editSheet()
}

/** Tên các dòng; `hidden: true` vì khi khung mở, Radix đặt aria-hidden lên nội dung phía sau. */
async function bodyRowNames() {
  const table = await screen.findByRole("table", { hidden: true })
  return within(table)
    .getAllByRole("row", { hidden: true })
    .slice(1)
    .map((r) => within(r).getAllByRole("cell", { hidden: true })[0].textContent)
}

describe("Sửa danh mục — US3", () => {
  it("1–2. đổi tên: thấy đường dẫn không đổi, lưu đủ 5 trường + version, toast, dòng nháy", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await openEdit(user, "Bánh kẹo")
    expect(screen.getByText(f.slug("banh-keo"))).toBeInTheDocument()
    expect(
      screen.getByRole("row", { current: true, hidden: true })
    ).toHaveTextContent("Bánh kẹo")

    await user.clear(nameInput())
    await user.type(nameInput(), "Bánh kẹo & Snack")
    await user.click(saveButton())

    expect(await screen.findByText(f.saved)).toBeInTheDocument()
    expect(api.puts).toEqual([
      {
        id: 3,
        body: {
          name: "Bánh kẹo & Snack",
          description: null,
          parentId: null,
          visible: true,
          version: 1,
        },
      },
    ])
    const row = (await screen.findByText("Bánh kẹo & Snack")).closest("tr")
    expect(row).toHaveTextContent("/banh-keo")
    expect(row).toHaveAttribute("data-flash", "true")
  })

  it("mở từ mục Sửa của menu dòng", async () => {
    const user = userEvent.setup()
    fakeCategoryServer(seed())
    renderCategoriesPage()

    await user.click(
      await screen.findByRole("button", {
        name: t.categories.menu.trigger("Bia"),
      })
    )
    await user.click(
      screen.getByRole("menuitem", { name: t.categories.menu.edit })
    )
    await editSheet()
    expect(nameInput()).toHaveValue("Bia")
    expect(parentSelect()).toHaveValue("1")
  })

  it("3. đổi cha: Bia sang cuối các con của Đồ có cồn", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await openEdit(user, "Bia")
    await user.selectOptions(parentSelect(), "2")
    await user.click(saveButton())

    await screen.findByText(f.saved)
    expect(api.puts[0].body).toMatchObject({ parentId: 2, version: 2 })
    await waitFor(async () =>
      expect(await bodyRowNames()).toEqual([
        "Đồ uống2/50",
        "Nước ngọt",
        "Sữa",
        "Đồ có cồn2/50",
        "Rượu",
        "Bia",
        "Bánh kẹo0/50",
      ])
    )
  })

  it("4. chọn Không có (danh mục gốc): Bia thành gốc, đứng cuối", async () => {
    const user = userEvent.setup()
    fakeCategoryServer(seed())
    renderCategoriesPage()

    await openEdit(user, "Bia")
    await user.selectOptions(parentSelect(), "")
    await user.click(saveButton())

    await screen.findByText(f.saved)
    await waitFor(async () =>
      expect((await bodyRowNames()).at(-1)).toBe("Bia0/50")
    )
  })

  it("5. gốc đang có con: trường cha khoá kèm giải thích", async () => {
    const user = userEvent.setup()
    fakeCategoryServer(seed())
    renderCategoriesPage()

    await openEdit(user, "Đồ uống")
    expect(parentSelect()).toBeDisabled()
    expect(parentSelect()).toHaveAccessibleDescription(f.parentLocked(3))
  })

  it("6–7. xung đột: giữ dữ liệu đang nhập; Tải bản mới nhất thay form, liệt kê trường khác; lưu lại được", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await openEdit(user, "Đồ uống")
    // B lưu trước: đổi mô tả, tăng version.
    const node = locate(api.tree, 1)!.node
    node.description = "Nước giải khát các loại"
    node.version = 5

    await user.clear(nameInput())
    await user.type(nameInput(), "Thức uống")
    await user.click(saveButton())

    const sheet = await editSheet()
    const banner = await within(sheet).findByRole("status")
    expect(banner).toHaveTextContent(f.conflict)
    expect(nameInput()).toHaveValue("Thức uống")
    expect(descriptionInput()).toHaveValue("Giải khát")

    await user.click(within(banner).getByRole("button", { name: f.loadLatest }))
    expect(
      await within(sheet).findByText(
        f.changedFields(
          [f.fieldLabels.name, f.fieldLabels.description].join(f.listSeparator)
        )
      )
    ).toBeInTheDocument()
    expect(nameInput()).toHaveValue("Đồ uống")
    expect(descriptionInput()).toHaveValue("Nước giải khát các loại")

    await user.clear(nameInput())
    await user.type(nameInput(), "Thức uống")
    await user.click(saveButton())
    await screen.findByText(f.saved)
    expect(api.puts.at(-1)?.body).toMatchObject({
      name: "Thức uống",
      description: "Nước giải khát các loại",
      version: 5,
    })
  })

  it("8. danh mục đã bị xoá khi lưu → thay khung bằng thông báo + Đóng; cây tải lại", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await openEdit(user, "Bánh kẹo")
    api.tree.splice(2, 1)
    await user.type(nameInput(), " mới")
    await user.click(saveButton())

    const sheet = await editSheet()
    expect(await within(sheet).findByRole("alert")).toHaveTextContent(
      t.categories.errors.notFound
    )
    expect(within(sheet).queryByRole("textbox")).not.toBeInTheDocument()
    await waitFor(async () =>
      expect(await bodyRowNames()).not.toContain("Bánh kẹo0/50")
    )

    // Đóng không hỏi bỏ thay đổi.
    await user.click(
      within(sheet).getAllByRole("button", { name: t.common.close })[0]
    )
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  it("8b. bị xoá giữa lúc xung đột → Tải bản mới nhất trả 404 → thông báo đã bị xoá", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await openEdit(user, "Bánh kẹo")
    locate(api.tree, 3)!.node.version = 9
    await user.type(nameInput(), " mới")
    await user.click(saveButton())
    const sheet = await editSheet()
    const banner = await within(sheet).findByRole("status")

    api.tree.splice(2, 1)
    await user.click(within(banner).getByRole("button", { name: f.loadLatest }))
    expect(await within(sheet).findByRole("alert")).toHaveTextContent(
      t.categories.errors.notFound
    )
  })

  it("9. cha vừa thành danh mục con (422 INVALID_PARENT) → lỗi ô cha, cây tải lại", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed(), {
      onPut: () => problem(422, "CATEGORY_INVALID_PARENT"),
    })
    renderCategoriesPage()

    await openEdit(user, "Bia")
    const gets = api.gets
    await user.selectOptions(parentSelect(), "3")
    await user.click(saveButton())

    await waitFor(() =>
      expect(parentSelect()).toHaveAttribute("aria-invalid", "true")
    )
    expect(parentSelect()).toHaveAccessibleDescription(
      expect.stringContaining(f.fieldErrors.invalidParent)
    )
    expect(parentSelect()).toHaveFocus()
    await waitFor(() => expect(api.gets).toBeGreaterThan(gets))
  })

  it("10. mất mạng → toast có Thử lại, giữ dữ liệu", async () => {
    const user = userEvent.setup()
    let fail = true
    const api = fakeCategoryServer(seed(), {
      onPut: () => (fail ? HttpResponse.error() : undefined),
    })
    renderCategoriesPage()

    await openEdit(user, "Bia")
    await user.type(nameInput(), " hơi")
    await user.click(saveButton())

    expect(
      await screen.findByText(t.categories.errors.connection)
    ).toBeInTheDocument()
    expect(nameInput()).toHaveValue("Bia hơi")

    fail = false
    await user.click(screen.getByRole("button", { name: t.common.retry }))
    await screen.findByText(f.saved)
    expect(api.puts).toHaveLength(2)
    expect(api.puts[1].body).toEqual(api.puts[0].body)
  })

  it("cây tải lại nền không đè dữ liệu đang nhập", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    const client = renderCategoriesPage()

    await openEdit(user, "Bia")
    await user.type(nameInput(), " hơi")
    locate(api.tree, 12)!.node.name = "Bia lon"
    await client.invalidateQueries({ queryKey: categoryKeys.all })

    await waitFor(async () => expect(await bodyRowNames()).toContain("Bia lon"))
    expect(nameInput()).toHaveValue("Bia hơi")
  })

  it("đổi Hiển thị với khách gửi visible mới", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await openEdit(user, "Bia")
    await user.click(screen.getByRole("switch", { name: f.visible }))
    await user.click(saveButton())

    await screen.findByText(f.saved)
    expect(api.puts[0].body).toMatchObject({ visible: false })
  })
})
