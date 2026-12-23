import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { createHold } from "@/features/auth/test/hold"
import { t } from "@/locales"

import {
  fakeProductServer,
  type FakeProductOptions,
} from "../test/fake-product-server"
import { heading } from "../test/form-driver"
import { makeImage, makeProduct } from "../test/product-fixtures"
import { renderProducts, sampleCategories } from "../test/render-products"

/*
 * Kéo bằng chuột và phím mũi tên cần đo bố cục, jsdom không làm được: kiểm trên Chrome theo quickstart. Kéo thả và
 * menu dùng chung một đường lưu nên phần lưu / lỗi / trả thứ tự được kiểm ở đây.
 */

const texts = t.products.images
const menu = texts.menu

async function open(count = 3, options: FakeProductOptions = {}) {
  const user = userEvent.setup()
  const fake = fakeProductServer(
    [
      makeProduct({
        id: 5,
        name: "Coca",
        images: Array.from({ length: count }, (_, i) => makeImage(i + 1, i)),
      }),
    ],
    { categories: sampleCategories(), ...options }
  )
  renderProducts("/products/5")
  await heading("Coca")
  const openMenu = async (position: number) => {
    await user.click(
      screen.getByRole("button", {
        name: menu.trigger(texts.position(position)),
      })
    )
    await screen.findByRole("menu")
  }
  const choose = async (position: number, item: string) => {
    await openMenu(position)
    await user.click(screen.getByRole("menuitem", { name: item }))
  }
  return { user, openMenu, choose, ...fake }
}

/** Id ảnh theo thứ tự trên màn hình. */
const shown = () =>
  screen
    .queryAllByRole("img", { name: /của Coca/, hidden: true })
    .map((img) => Number(/image-(\d+)/.exec(img.getAttribute("src")!)![1]))

describe("Sắp xếp và gỡ ảnh — US5", () => {
  it("5. Đặt làm ảnh đại diện → lên đầu ngay, lưu đủ mọi id, đọc vị trí mới", async () => {
    const { choose, state } = await open()
    await choose(3, menu.makeCover)
    expect(shown()).toEqual([3, 1, 2])
    expect(screen.getByText(texts.reorder.moved(3, 1))).toBeInTheDocument()
    await waitFor(() => expect(state.orders).toEqual([[3, 1, 2]]))
  })

  it("Chuyển lên trước / ra sau; hai lượt liên tiếp gửi nối tiếp đúng thứ tự", async () => {
    const hold = createHold()
    const { choose, state } = await open(3, {
      onOrder: async (_ids, n) => {
        if (n === 1) await hold.wait()
        return undefined
      },
    })
    await choose(1, menu.moveBack)
    await choose(3, menu.moveForward)
    expect(shown()).toEqual([2, 3, 1])
    expect(state.orders).toEqual([[2, 1, 3]])
    hold.release()
    await waitFor(() =>
      expect(state.orders).toEqual([
        [2, 1, 3],
        [2, 3, 1],
      ])
    )
    await waitFor(() => expect(shown()).toEqual([2, 3, 1]))
  })

  it("lượt đầu lỗi, lượt sau thành công → màn hình đúng thứ tự đã lưu", async () => {
    const hold = createHold()
    const { choose, find } = await open(3, {
      onOrder: async (_ids, n) => {
        if (n > 1) return undefined
        await hold.wait()
        return HttpResponse.error()
      },
    })
    await choose(1, menu.moveBack)
    await choose(3, menu.moveForward)
    hold.release()
    await screen.findByText(t.products.errors.connection)
    await waitFor(() =>
      expect(find(5)?.images.map((i) => i.id)).toEqual([2, 3, 1])
    )
    await waitFor(() => expect(shown()).toEqual([2, 3, 1]))
  })

  it("6. người khác vừa thêm ảnh → trả thứ tự cũ, tải lại ảnh, báo thử lại", async () => {
    const { choose, find } = await open()
    find(5)!.images.push(makeImage(9, 3))
    await choose(3, menu.makeCover)
    expect(
      await screen.findByText(t.products.errors.orderInvalid)
    ).toBeInTheDocument()
    await waitFor(() => expect(shown()).toEqual([1, 2, 3, 9]))
  })

  it("mất kết nối khi sắp → trả thứ tự cũ, Thử lại lưu được", async () => {
    const { user, choose, state } = await open(3, {
      onOrder: (_ids, n) => (n === 1 ? HttpResponse.error() : undefined),
    })
    await choose(3, menu.makeCover)
    await screen.findByText(t.products.errors.connection)
    expect(shown()).toEqual([1, 2, 3])
    await user.click(screen.getByRole("button", { name: t.common.retry }))
    await waitFor(() => expect(shown()).toEqual([3, 1, 2]))
    expect(state.orders).toHaveLength(2)
  })

  it("7. gỡ ảnh đại diện → hỏi, focus ở Huỷ; xong thì ảnh sau thành đại diện", async () => {
    const { user, choose, state } = await open(2)
    await choose(1, menu.remove)
    const dialog = await screen.findByRole("alertdialog", {
      name: texts.remove.title,
    })
    expect(dialog).toHaveAccessibleDescription(texts.remove.description)
    expect(screen.getByRole("button", { name: t.common.cancel })).toHaveFocus()
    await user.click(screen.getByRole("button", { name: texts.remove.confirm }))
    await screen.findByText(texts.remove.done)
    expect(state.imageDeletes).toEqual([1])
    expect(shown()).toEqual([2])
    expect(screen.getByText(texts.cover).closest("li")).toContainElement(
      screen.getByRole("img", { name: texts.alt(1, "Coca") })
    )
  })

  it("ảnh đã được gỡ từ trước → báo, đóng hộp, tải lại ảnh", async () => {
    const { user, choose, find } = await open(3)
    find(5)!.images.splice(0, 1)
    await choose(1, menu.remove)
    await user.click(
      await screen.findByRole("button", { name: texts.remove.confirm })
    )
    await screen.findByText(t.products.errors.imageNotFound)
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    await waitFor(() => expect(shown()).toEqual([2, 3]))
  })

  it("mục khoá có lý do: ảnh đầu, một ảnh", async () => {
    const { openMenu } = await open(1)
    await openMenu(1)
    const cover = screen.getByRole("menuitem", { name: menu.makeCover })
    expect(cover).toHaveAttribute("aria-disabled", "true")
    expect(cover).toHaveAccessibleDescription(texts.locked.first)
    expect(
      screen.getByRole("menuitem", { name: menu.moveBack })
    ).toHaveAccessibleDescription(texts.locked.last)
    expect(
      screen.getByRole("menuitem", { name: menu.remove })
    ).not.toHaveAttribute("aria-disabled")
  })

  it("đang tải ảnh → khoá sắp xếp và gỡ; đang sắp xếp → khoá thêm", async () => {
    const upload = createHold()
    const order = createHold()
    const { user, openMenu, choose } = await open(3, {
      onUpload: async () => {
        await upload.wait()
        return undefined
      },
      onOrder: async () => {
        await order.wait()
        return undefined
      },
    })
    await user.upload(
      document.querySelector<HTMLInputElement>('input[type="file"]')!,
      new File(["a"], "a.jpg", { type: "image/jpeg" })
    )
    await openMenu(2)
    for (const item of [menu.makeCover, menu.moveBack, menu.remove])
      expect(
        screen.getByRole("menuitem", { name: item })
      ).toHaveAccessibleDescription(texts.locked.busy)
    await user.keyboard("{Escape}")
    upload.release()
    const add = screen.getByRole("button", { name: texts.add })
    await waitFor(() => expect(add).toBeEnabled())

    await choose(2, menu.makeCover)
    await waitFor(() => expect(add).toBeDisabled())
    order.release()
    await waitFor(() => expect(add).toBeEnabled())
  })
})
