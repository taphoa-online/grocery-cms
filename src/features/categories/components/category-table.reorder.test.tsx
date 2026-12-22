import { cleanup, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import { makeRoot } from "../test/category-fixtures"
import {
  fakeCategoryServer,
  problem,
  renderCategoriesPage,
} from "../test/render-page"

/*
 * US5 qua menu dòng ("Chuyển lên/xuống" dùng cùng đường lưu với kéo thả). Kéo bằng chuột / bàn phím cần đo
 * bố cục — jsdom không làm được — kiểm thủ công ở quickstart bước 8–9; ẩn tay nắm dưới 768px / cảm ứng
 * là CSS media query (kịch bản 8), cũng kiểm thủ công.
 */

const m = t.categories.menu
const r = t.categories.reorder
const reasons = t.categories.disabledReasons

const seed = () => [
  makeRoot({ id: 1, name: "Đồ uống" }, [
    { id: 11, name: "Nước ngọt" },
    { id: 12, name: "Bia" },
    { id: 13, name: "Sữa" },
  ]),
  makeRoot({ id: 2, name: "Gia vị" }),
  makeRoot({ id: 3, name: "Bánh kẹo" }, [{ id: 31, name: "Kẹo" }]),
]

/** Tên gốc theo thứ tự trên màn hình: nút cuối của ô tên (trước nó có thể là nút thu gọn). */
async function rootNames() {
  const table = await screen.findByRole("table", {
    name: t.categories.tableLabel,
  })
  return within(table)
    .getAllByRole("row")
    .filter((row) => row.getAttribute("data-depth") === "0")
    .map(
      (row) =>
        within(within(row).getAllByRole("cell")[1])
          .getAllByRole("button")
          .at(-1)?.textContent
    )
}

async function childNames(rootName: string) {
  const table = await screen.findByRole("table", {
    name: t.categories.tableLabel,
  })
  const rows = within(table).getAllByRole("row").slice(1)
  const start = rows.findIndex((row) =>
    within(row).queryByRole("button", { name: m.trigger(rootName) })
  )
  const names: string[] = []
  for (const row of rows.slice(start + 1)) {
    if (row.getAttribute("data-depth") !== "1") break
    names.push(within(row).getAllByRole("cell")[1].textContent ?? "")
  }
  return names
}

async function openMenu(
  user: ReturnType<typeof userEvent.setup>,
  name: string
) {
  await user.click(await screen.findByRole("button", { name: m.trigger(name) }))
  return screen.findByRole("menu")
}

async function chooseFromMenu(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
  item: string
) {
  await openMenu(user, name)
  await user.click(screen.getByRole("menuitem", { name: item }))
}

describe("Sắp xếp trong cùng cấp — US5", () => {
  it("7 + 1 + 9. Chuyển lên: đổi ngay, có chỉ báo đang lưu, gửi đủ id của cấp, báo aria-live; lưu xong tải lại cây; mở lại trang vẫn giữ", async () => {
    const user = userEvent.setup()
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    const api = fakeCategoryServer(seed(), { holdOrder: () => held })
    renderCategoriesPage()
    expect(await rootNames()).toEqual(["Đồ uống", "Gia vị", "Bánh kẹo"])

    await chooseFromMenu(user, "Gia vị", m.moveUp)

    expect(await rootNames()).toEqual(["Gia vị", "Đồ uống", "Bánh kẹo"])
    expect(
      screen.getByRole("progressbar", { name: t.common.loading })
    ).toBeInTheDocument()
    expect(
      screen.getByText(r.movedUp("Gia vị", 1, r.rootLevel))
    ).toBeInTheDocument()

    release()
    await waitFor(() =>
      expect(screen.queryByRole("progressbar")).not.toBeInTheDocument()
    )
    expect(api.orders).toEqual([{ parentId: null, orderedIds: [2, 1, 3] }])
    expect(api.gets).toBe(2)

    cleanup()
    renderCategoriesPage()
    expect(await rootNames()).toEqual(["Gia vị", "Đồ uống", "Bánh kẹo"])
  })

  it("Chuyển xuống một danh mục con: chỉ đổi trong cấp con, câu báo nêu tên cha", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()

    await chooseFromMenu(user, "Nước ngọt", m.moveDown)

    expect(await childNames("Đồ uống")).toEqual(["Bia", "Nước ngọt", "Sữa"])
    expect(
      screen.getByText(r.movedDown("Nước ngọt", 2, "Đồ uống"))
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(api.orders).toEqual([{ parentId: 1, orderedIds: [12, 11, 13] }])
    )
    expect(await rootNames()).toEqual(["Đồ uống", "Gia vị", "Bánh kẹo"])
  })

  it("chuyển hai lần liên tiếp khi lượt đầu chưa xong: gửi nối tiếp đúng thứ tự, kết quả là thứ tự cuối", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed(), { orderDelayMs: 50 })
    renderCategoriesPage()

    await chooseFromMenu(user, "Đồ uống", m.moveDown)
    await chooseFromMenu(user, "Đồ uống", m.moveDown)

    expect(await rootNames()).toEqual(["Gia vị", "Bánh kẹo", "Đồ uống"])
    await waitFor(() => expect(api.orders).toHaveLength(2))
    expect(api.orders).toEqual([
      { parentId: null, orderedIds: [2, 1, 3] },
      { parentId: null, orderedIds: [2, 3, 1] },
    ])
    await waitFor(() =>
      expect(screen.queryByRole("progressbar")).not.toBeInTheDocument()
    )
    expect(await rootNames()).toEqual(["Gia vị", "Bánh kẹo", "Đồ uống"])
  })

  it("7. đầu cấp khoá Chuyển lên, cuối cấp khoá Chuyển xuống, kèm lý do", async () => {
    const user = userEvent.setup()
    fakeCategoryServer(seed())
    renderCategoriesPage()

    let menu = await openMenu(user, "Đồ uống")
    const up = within(menu).getByRole("menuitem", { name: m.moveUp })
    expect(up).toHaveAttribute("aria-disabled", "true")
    expect(up).toHaveAccessibleDescription(reasons.firstInLevel)
    expect(
      within(menu).getByRole("menuitem", { name: m.moveDown })
    ).not.toHaveAttribute("aria-disabled")
    await user.keyboard("{Escape}")

    menu = await openMenu(user, "Sữa")
    const down = within(menu).getByRole("menuitem", { name: m.moveDown })
    expect(down).toHaveAttribute("aria-disabled", "true")
    expect(down).toHaveAccessibleDescription(reasons.lastInLevel)
  })

  it("6. cấp chỉ có 1 danh mục: tay nắm không kéo được, hai mục chuyển đều khoá", async () => {
    const user = userEvent.setup()
    fakeCategoryServer(seed())
    renderCategoriesPage()

    expect(
      await screen.findByRole("button", { name: r.handle("Kẹo") })
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: r.handle("Bia") })).toBeEnabled()
    expect(
      screen.getByRole("button", { name: r.handle("Gia vị") })
    ).toBeEnabled()

    const menu = await openMenu(user, "Kẹo")
    for (const name of [m.moveUp, m.moveDown]) {
      const item = within(menu).getByRole("menuitem", { name })
      expect(item).toHaveAttribute("aria-disabled", "true")
      expect(item).toHaveAccessibleDescription(reasons.onlyInLevel)
    }
  })

  it("4. danh sách vừa đổi ở nơi khác (422): trả thứ tự cũ, báo lỗi, tải lại cây", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed(), {
      onOrder: () => problem(422, "CATEGORY_ORDER_INVALID", "trace-order"),
    })
    renderCategoriesPage()
    await rootNames()

    await chooseFromMenu(user, "Gia vị", m.moveUp)

    expect(
      await screen.findByText(t.categories.errors.orderInvalid)
    ).toBeInTheDocument()
    expect(
      screen.getByText(t.common.traceId("trace-order"))
    ).toBeInTheDocument()
    expect(await rootNames()).toEqual(["Đồ uống", "Gia vị", "Bánh kẹo"])
    await waitFor(() => expect(api.gets).toBe(2))
  })

  it("5. mất mạng: trả thứ tự cũ, toast có Thử lại; bấm Thử lại thì lưu được", async () => {
    const user = userEvent.setup()
    let offline = true
    const api = fakeCategoryServer(seed(), {
      onOrder: () => (offline ? HttpResponse.error() : undefined),
    })
    renderCategoriesPage()
    await rootNames()

    await chooseFromMenu(user, "Gia vị", m.moveUp)

    expect(
      await screen.findByText(t.categories.errors.connection)
    ).toBeInTheDocument()
    expect(await rootNames()).toEqual(["Đồ uống", "Gia vị", "Bánh kẹo"])
    expect(api.gets).toBe(1)

    offline = false
    await user.click(screen.getByRole("button", { name: t.common.retry }))

    await waitFor(() => expect(api.orders).toHaveLength(2))
    expect(api.orders[1]).toEqual({ parentId: null, orderedIds: [2, 1, 3] })
    await waitFor(() => expect(api.gets).toBe(2))
    expect(await rootNames()).toEqual(["Gia vị", "Đồ uống", "Bánh kẹo"])
  })

  it("10. cha vừa bị xoá ở nơi khác (404): trả thứ tự cũ, báo danh mục đã bị xoá, tải lại cây", async () => {
    const user = userEvent.setup()
    const api = fakeCategoryServer(seed())
    renderCategoriesPage()
    await rootNames()
    api.tree.splice(0, 1)

    await chooseFromMenu(user, "Nước ngọt", m.moveDown)

    expect(
      await screen.findByText(t.categories.errors.orderParentGone)
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByText("Nước ngọt")).not.toBeInTheDocument()
    )
    expect(await rootNames()).toEqual(["Gia vị", "Bánh kẹo"])
  })
})
