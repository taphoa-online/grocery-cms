import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import { makeCategory, makeRoot } from "../test/category-fixtures"
import {
  problem,
  renderCategoriesPage,
  fakeCategoryServer,
} from "../test/render-page"

const f = t.categories.form
const drinks = () =>
  makeRoot({ id: 1, name: "Đồ uống", slug: "do-uong" }, [
    { id: 11, name: "Nước ngọt" },
    { id: 12, name: "Bia" },
    { id: 13, name: "Sữa" },
  ])

const sheet = (name: string = f.titleCreate) =>
  screen.findByRole("dialog", { name })
const nameInput = () => screen.getByRole("textbox", { name: f.name })
const descriptionInput = () =>
  screen.getByRole("textbox", { name: f.descriptionField })
const parentSelect = () => screen.getByRole("combobox", { name: f.parent })
const saveButton = () => screen.getByRole("button", { name: f.save })

async function openFromHeader(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole("button", { name: t.categories.add })
  )
  return sheet()
}

describe("Thêm danh mục — US2", () => {
  it("1. thêm gốc: gửi đúng body, đóng khung, toast, dòng mới ở cuối và nháy", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer([])
    renderCategoriesPage()

    await openFromHeader(user)
    await user.type(nameInput(), "  Đồ   uống ")
    await user.click(saveButton())

    expect(await screen.findByText(t.categories.added)).toBeInTheDocument()
    expect(api.posts).toEqual([
      { name: "Đồ uống", description: null, parentId: null },
    ])
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    const row = screen.getByText("Đồ uống").closest("tr") as HTMLElement
    expect(
      within(row).getByText(t.categories.visibility.visible)
    ).toBeInTheDocument()
    expect(row).toHaveAttribute("data-flash", "true")
  })

  it("2. thêm con: chọn cha, dòng mới ở cuối các con", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer([drinks()])
    renderCategoriesPage()

    await openFromHeader(user)
    await user.type(nameInput(), "Nước suối")
    await user.selectOptions(parentSelect(), "1")
    await user.click(saveButton())

    await screen.findByText(t.categories.added)
    expect(api.posts[0]).toMatchObject({ name: "Nước suối", parentId: 1 })
    const table = screen.getByRole("table")
    const names = within(table)
      .getAllByRole("row")
      .slice(1)
      .map((r) => within(r).getAllByRole("cell")[1].textContent)
    expect(names).toEqual([
      "Đồ uống4/50",
      "Nước ngọt",
      "Bia",
      "Sữa",
      "Nước suối",
    ])
  })

  it.each([[""], ["    "]])(
    "3. tên %j → không gửi, ô tên báo bắt buộc và nhận focus",
    async (name) => {
      const user = userEvent.setup()
      const api = fakeCategoryServer([drinks()])
      renderCategoriesPage()

      await openFromHeader(user)
      if (name) await user.type(nameInput(), name)
      await user.click(saveButton())

      expect(nameInput()).toHaveAttribute("aria-invalid", "true")
      expect(nameInput()).toHaveAccessibleDescription(
        expect.stringContaining(f.fieldErrors.required)
      )
      expect(nameInput()).toHaveFocus()
      expect(api.posts).toHaveLength(0)
    }
  )

  it("4. vượt giới hạn: bộ đếm báo vượt, không cho lưu; đếm sau chuẩn hoá", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer([drinks()])
    renderCategoriesPage()

    await openFromHeader(user)
    await user.click(nameInput())
    await user.paste("a".repeat(101))
    expect(screen.getByText(t.common.counter(101, 100))).toBeInTheDocument()

    await user.click(descriptionInput())
    await user.paste(`\n${"b".repeat(501)}\n`)
    expect(screen.getByText(t.common.counter(501, 500))).toBeInTheDocument()

    await user.click(saveButton())
    expect(api.posts).toHaveLength(0)
    expect(nameInput()).toHaveAccessibleDescription(
      expect.stringContaining(f.fieldErrors.tooLong(100))
    )
    expect(descriptionInput()).toHaveAttribute("aria-invalid", "true")
    expect(nameInput()).toHaveFocus()
  })

  it("5. tên trùng (409) → lỗi ở ô tên, giữ dữ liệu đã nhập", async () => {
    const user = userEvent.setup()
    fakeCategoryServer([drinks()], {
      onPost: () => problem(409, "CATEGORY_NAME_DUPLICATED"),
    })
    renderCategoriesPage()

    await openFromHeader(user)
    await user.type(nameInput(), " đồ UỐNG ")
    await user.type(descriptionInput(), "Ghi chú")
    await user.click(saveButton())

    await waitFor(() =>
      expect(nameInput()).toHaveAttribute("aria-invalid", "true")
    )
    expect(nameInput()).toHaveAccessibleDescription(
      expect.stringContaining(f.fieldErrors.duplicated)
    )
    expect(nameInput()).toHaveValue(" đồ UỐNG ")
    expect(descriptionInput()).toHaveValue("Ghi chú")
    expect(nameInput()).toHaveFocus()
  })

  it("6a. gốc đủ 50 con: lựa chọn bị khoá kèm lý do", async () => {
    const user = userEvent.setup()
    const full = makeRoot(
      { id: 1, name: "Đồ uống" },
      Array.from({ length: 50 }, (_, i) => ({ id: 100 + i }))
    )
    fakeCategoryServer([full, makeRoot({ id: 2, name: "Gia vị" })])
    renderCategoriesPage()

    await openFromHeader(user)
    const option = within(parentSelect()).getByRole("option", {
      name: f.parentFullOption("Đồ uống", 50),
    })
    expect(option).toBeDisabled()
    expect(
      within(parentSelect()).getByRole("option", { name: "Gia vị" })
    ).toBeEnabled()
  })

  it("6b. bị từ chối vì giới hạn (422) → banner cảnh báo cấp form, tải lại cây", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer([drinks()], {
      onPost: () => problem(422, "CATEGORY_LIMIT_REACHED", "trace-limit"),
    })
    renderCategoriesPage()

    await openFromHeader(user)
    const getsBefore = api.gets
    await user.type(nameInput(), "Nước suối")
    await user.click(saveButton())

    const dialog = await sheet()
    const banner = await within(dialog).findByRole("status")
    expect(banner).toHaveTextContent(t.categories.errors.limitReached)
    expect(banner).toHaveTextContent(t.common.traceId("trace-limit"))
    await waitFor(() => expect(api.gets).toBeGreaterThan(getsBefore))
  })

  it("6c. cha vừa bị xoá (422 PARENT_NOT_FOUND) → lỗi ở ô cha, tải lại cây", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer([drinks()], {
      onPost: () => problem(422, "CATEGORY_PARENT_NOT_FOUND"),
    })
    renderCategoriesPage()

    await openFromHeader(user)
    const getsBefore = api.gets
    await user.type(nameInput(), "Nước suối")
    await user.selectOptions(parentSelect(), "1")
    await user.click(saveButton())

    await waitFor(() =>
      expect(parentSelect()).toHaveAttribute("aria-invalid", "true")
    )
    expect(parentSelect()).toHaveAccessibleDescription(
      expect.stringContaining(f.fieldErrors.parentNotFound)
    )
    await waitFor(() => expect(api.gets).toBeGreaterThan(getsBefore))
  })

  // 500 dòng kéo được: jsdom dựng chậm (~4s), vượt mặc định 5s khi chạy cả bộ. Hiệu năng thật (SC-002) đo trên
  // trình duyệt ở T062, không dựa vào thời gian của test này.
  it("7. đủ 500 danh mục → nút Thêm danh mục khoá kèm lý do, bấm không mở khung", async () => {
    const user = userEvent.setup()
    const many = Array.from({ length: 500 }, (_, i) =>
      makeCategory({ id: i + 1 })
    )
    fakeCategoryServer(many)
    renderCategoriesPage()

    const button = await screen.findByRole("button", {
      name: t.categories.add,
    })
    expect(button).toHaveAttribute("aria-disabled", "true")
    expect(button).toHaveAccessibleDescription(
      t.categories.addDisabledTotalLimit
    )
    await user.click(button)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  }, 15_000)

  it("8. đang lưu: bấm lưu lần nữa không gửi thêm; nút hiện Đang lưu…", async () => {
    const user = userEvent.setup()
    // Giữ request lại để kịp bấm lần hai.
    const api = fakeCategoryServer([drinks()], { postDelayMs: 150 })
    renderCategoriesPage()

    await openFromHeader(user)
    await user.type(nameInput(), "Nước suối")
    await user.dblClick(saveButton())

    expect(await screen.findByRole("button", { name: f.saving })).toBeDisabled()
    await screen.findByText(t.categories.added)
    expect(api.posts).toHaveLength(1)
  })

  it("9. đóng khi đã nhập → hỏi bỏ thay đổi; Tiếp tục sửa giữ, Bỏ thay đổi đóng", async () => {
    const user = userEvent.setup()
    fakeCategoryServer([drinks()])
    renderCategoriesPage()

    await openFromHeader(user)
    await user.type(nameInput(), "Nước suối")
    await user.click(screen.getByRole("button", { name: t.common.cancel }))

    const confirm = await screen.findByRole("alertdialog", {
      name: f.discard.title,
    })
    await user.click(
      within(confirm).getByRole("button", { name: f.discard.keep })
    )
    expect(nameInput()).toHaveValue("Nước suối")

    await user.keyboard("{Escape}")
    await user.click(
      await screen.findByRole("button", { name: f.discard.confirm })
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  it("9b. đóng khi chưa nhập gì → đóng luôn, không hỏi", async () => {
    const user = userEvent.setup()
    fakeCategoryServer([drinks()])
    renderCategoriesPage()

    await openFromHeader(user)
    await user.click(screen.getByRole("button", { name: t.common.close }))
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  it("10. Thêm danh mục con từ menu dòng → cha điền sẵn; gốc đủ 50 thì mục khoá kèm lý do", async () => {
    const user = userEvent.setup()
    const full = makeRoot(
      { id: 2, name: "Gia vị" },
      Array.from({ length: 50 }, (_, i) => ({ id: 200 + i }))
    )
    fakeCategoryServer([drinks(), full])
    renderCategoriesPage()

    await user.click(
      await screen.findByRole("button", {
        name: t.categories.menu.trigger("Đồ uống"),
      })
    )
    await user.click(
      screen.getByRole("menuitem", { name: t.categories.menu.addChild })
    )
    await sheet(f.titleCreateChild)
    expect(parentSelect()).toHaveValue("1")
    await user.click(screen.getByRole("button", { name: t.common.close }))
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )

    await user.click(
      screen.getByRole("button", { name: t.categories.menu.trigger("Gia vị") })
    )
    const item = screen.getByRole("menuitem", {
      name: t.categories.menu.addChild,
    })
    expect(item).toHaveAttribute("aria-disabled", "true")
    expect(item).toHaveAccessibleDescription(
      t.categories.disabledReasons.parentFull
    )
  })

  it("dòng con không có Thêm danh mục con trong menu", async () => {
    const user = userEvent.setup()
    fakeCategoryServer([drinks()])
    renderCategoriesPage()

    await user.click(
      await screen.findByRole("button", {
        name: t.categories.menu.trigger("Bia"),
      })
    )
    expect(
      screen.queryByRole("menuitem", { name: t.categories.menu.addChild })
    ).not.toBeInTheDocument()
  })

  it("11. mô tả nhiều dòng giữ xuống dòng, bỏ khoảng trắng và dòng trống đầu cuối", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer([drinks()])
    renderCategoriesPage()

    await openFromHeader(user)
    await user.type(nameInput(), "Đồ khô")
    await user.click(descriptionInput())
    await user.paste("\n  Nước ngọt, bia\nSữa các loại  \n\n")
    await user.click(saveButton())

    await screen.findByText(t.categories.added)
    expect(api.posts[0].description).toBe("Nước ngọt, bia\nSữa các loại")
  })

  it("mất mạng → toast lỗi có Thử lại, giữ khung; Thử lại gửi lại đúng body", async () => {
    const user = userEvent.setup()
    let fail = true
    const api = fakeCategoryServer([drinks()], {
      onPost: () => (fail ? HttpResponse.error() : undefined),
    })
    renderCategoriesPage()

    await openFromHeader(user)
    await user.type(nameInput(), "Nước suối")
    await user.click(saveButton())

    expect(
      await screen.findByText(t.categories.errors.connection)
    ).toBeInTheDocument()
    expect(nameInput()).toHaveValue("Nước suối")

    fail = false
    await user.click(screen.getByRole("button", { name: t.common.retry }))
    await screen.findByText(t.categories.added)
    expect(api.posts).toEqual([
      { name: "Nước suối", description: null, parentId: null },
      { name: "Nước suối", description: null, parentId: null },
    ])
  })

  it("chờ lâu vẫn chỉ một request khi nhấn Enter liên tục", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer([drinks()], { postDelayMs: 150 })
    renderCategoriesPage()
    await openFromHeader(user)
    await user.type(nameInput(), "Nước suối")
    await user.keyboard("{Enter}{Enter}{Enter}")
    await screen.findByText(t.categories.added)
    expect(api.posts).toHaveLength(1)
  })
})
