import { act, screen, waitFor, within } from "@testing-library/react"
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
import { heading, textField } from "../test/form-driver"
import { makeImage, makeProduct } from "../test/product-fixtures"
import { renderProducts, sampleCategories } from "../test/render-products"

const texts = t.products.images
const { reasons, status } = texts

const file = (name: string, type = "image/jpeg", size?: number) => {
  const f = new File(["abc"], name, { type })
  // Giả dung lượng, khỏi cấp phát 5MB thật.
  if (size !== undefined) Object.defineProperty(f, "size", { value: size })
  return f
}

async function open(
  options: FakeProductOptions = {},
  { images = 0, applyAccept = true } = {}
) {
  // applyAccept: false = người dùng chọn "Mọi tệp" trong hộp chọn của máy.
  const user = userEvent.setup({ applyAccept })
  const fake = fakeProductServer(
    [
      makeProduct({
        id: 5,
        name: "Coca",
        images: Array.from({ length: images }, (_, i) => makeImage(i + 1, i)),
      }),
    ],
    { categories: sampleCategories(), ...options }
  )
  const view = renderProducts("/products/5")
  await heading("Coca")
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
  const choose = (...files: File[]) => user.upload(input, files)
  return { user, choose, ...fake, ...view }
}

const row = (name: string) =>
  within(screen.getByRole("list", { name: texts.uploadList })).getByRole(
    "listitem",
    { name }
  )
const grid = () => screen.queryAllByRole("img", { name: /của Coca/ })
const addButton = () => screen.getByRole("button", { name: texts.add })
const action = (label: string, name: string) =>
  screen.getByRole("button", { name: texts.actionFor(label, name) })

describe("Thêm ảnh — US5", () => {
  it("1. chọn 3 tệp → gửi lần lượt đúng thứ tự, mỗi lúc một tệp, ảnh đầu là đại diện", async () => {
    const hold = createHold()
    const { choose, state } = await open({
      onUpload: async (_name, n) => {
        if (n === 2) await hold.wait()
        return undefined
      },
    })
    expect(screen.getByText(texts.empty)).toBeInTheDocument()
    await choose(file("a.jpg"), file("b.jpg"), file("c.jpg"))

    await waitFor(() => expect(state.uploads).toEqual(["a.jpg", "b.jpg"]))
    expect(row("a.jpg")).toHaveTextContent(status.saved)
    expect(within(row("b.jpg")).getByRole("progressbar")).toBeInTheDocument()
    expect(row("c.jpg")).toHaveTextContent(status.queued)
    expect(addButton()).toBeDisabled()

    hold.release()
    await waitFor(() => expect(grid()).toHaveLength(3))
    expect(state.uploads).toEqual(["a.jpg", "b.jpg", "c.jpg"])
    expect(state.maxParallelUploads).toBe(1)
    expect(grid()[0]).toHaveAttribute("src", expect.stringContaining("a.jpg"))
    expect(grid()[0].closest("li")).toHaveTextContent(texts.cover)
    expect(
      screen.getByRole("heading", { name: texts.title(3, 8) })
    ).toBeInTheDocument()
    expect(
      screen.getByText(texts.announce("c.jpg", status.saved))
    ).toBeInTheDocument()
  })

  it("2. tệp quá 5MB, HEIC, rỗng → loại kèm lý do, không gửi; tệp hợp lệ vẫn gửi", async () => {
    const { choose, state } = await open({}, { applyAccept: false })
    await choose(
      file("lon.jpg", "image/jpeg", 5_242_881),
      file("ip.heic", "image/heic"),
      file("rong.png", "image/png", 0),
      file("ok.webp", "image/webp")
    )
    await waitFor(() => expect(row("ok.webp")).toHaveTextContent(status.saved))
    expect(row("lon.jpg")).toHaveTextContent(reasons.tooLarge)
    expect(row("ip.heic")).toHaveTextContent(reasons.wrongType)
    expect(row("rong.png")).toHaveTextContent(reasons.empty)
    expect(state.uploads).toEqual(["ok.webp"])
  })

  it("3. đang có 6 ảnh, chọn 4 → gửi 2 tệp đầu, 2 tệp sau báo đủ 8", async () => {
    const { choose, state } = await open({}, { images: 6 })
    await choose(...["a", "b", "c", "d"].map((n) => file(`${n}.jpg`)))
    await waitFor(() => expect(grid()).toHaveLength(8))
    expect(state.uploads).toEqual(["a.jpg", "b.jpg"])
    expect(row("c.jpg")).toHaveTextContent(reasons.noSlot)
    expect(row("d.jpg")).toHaveTextContent(reasons.noSlot)
  })

  it("4. đủ 8 ảnh → khoá nút thêm kèm lý do", async () => {
    await open({}, { images: 8 })
    expect(addButton()).toBeDisabled()
    expect(addButton()).toHaveAccessibleDescription(texts.full(8))
  })

  it("lỗi của riêng tệp (đổi đuôi) → báo đúng tệp, tệp sau vẫn tải", async () => {
    const { choose, state } = await open({
      onUpload: (name) =>
        name === "gia.jpg"
          ? problem(400, "PRODUCT_IMAGE_INVALID", "trace-gia")
          : undefined,
    })
    await choose(file("gia.jpg"), file("b.jpg"))
    await waitFor(() => expect(row("b.jpg")).toHaveTextContent(status.saved))
    expect(row("gia.jpg")).toHaveTextContent(reasons.invalidImage)
    expect(row("gia.jpg")).toHaveTextContent(t.common.traceId("trace-gia"))
    expect(state.uploads).toHaveLength(2)
    expect(
      screen.queryByRole("button", {
        name: texts.actionFor(t.common.retry, "gia.jpg"),
      })
    ).not.toBeInTheDocument()
  })

  it("8. mất mạng ở tệp 2 mà ảnh chưa lưu → giữ tệp 1, dừng tệp 3, thử lại không trùng", async () => {
    const { user, choose, state } = await open({
      onUpload: (_name, n) => (n === 2 ? HttpResponse.error() : undefined),
    })
    await choose(file("a.jpg"), file("b.jpg"), file("c.jpg"))
    await waitFor(() =>
      expect(row("b.jpg")).toHaveTextContent(reasons.connection)
    )
    expect(row("a.jpg")).toHaveTextContent(status.saved)
    expect(row("c.jpg")).toHaveTextContent(reasons.stopped)
    expect(state.uploads).toHaveLength(2)

    await user.click(action(t.common.retry, "b.jpg"))
    await waitFor(() => expect(row("b.jpg")).toHaveTextContent(status.saved))
    // Bấm thử lại tệp nào thì chỉ tệp đó chạy.
    expect(row("c.jpg")).toHaveTextContent(reasons.stopped)
    await user.click(action(t.common.retry, "c.jpg"))
    await waitFor(() => expect(grid()).toHaveLength(3))
    expect(state.uploads).toEqual(["a.jpg", "b.jpg", "b.jpg", "c.jpg"])
  })

  it("mất phản hồi nhưng ảnh ĐÃ lưu → hiện ảnh, yêu cầu kiểm tra, không tự gửi lại", async () => {
    const { user, choose, state, find } = await open({
      afterUpload: () => HttpResponse.error(),
    })
    await choose(file("a.jpg"))
    await waitFor(() =>
      expect(row("a.jpg")).toHaveTextContent(reasons.maybeSaved)
    )
    expect(grid()).toHaveLength(1)
    await user.click(action(texts.dismiss, "a.jpg"))
    expect(
      screen.queryByRole("list", { name: texts.uploadList })
    ).not.toBeInTheDocument()
    expect(state.uploads).toHaveLength(1)
    expect(find(5)?.images).toHaveLength(1)
  })

  it("mất mạng hẳn: đọc lại ảnh cũng lỗi → chỉ có Kiểm tra lại; đọc được rồi mới cho thử lại", async () => {
    let offline = false
    const { user, choose } = await open({
      onUpload: () => {
        offline = true
        return HttpResponse.error()
      },
      onGet: () => (offline ? HttpResponse.error() : undefined),
    })
    await choose(file("a.jpg"))
    await waitFor(() =>
      expect(row("a.jpg")).toHaveTextContent(status.uncertain)
    )
    expect(
      screen.queryByRole("button", {
        name: texts.actionFor(t.common.retry, "a.jpg"),
      })
    ).not.toBeInTheDocument()

    await user.click(action(texts.recheck, "a.jpg"))
    expect(await screen.findByText(texts.readFailed)).toBeInTheDocument()
    offline = false
    await user.click(action(texts.recheck, "a.jpg"))
    await waitFor(() =>
      expect(row("a.jpg")).toHaveTextContent(reasons.connection)
    )
    expect(action(t.common.retry, "a.jpg")).toBeEnabled()
  })

  it("9. kho ảnh ngưng → báo rõ, dừng tệp sau, form thông tin vẫn lưu được", async () => {
    const { user, choose, state } = await open({
      onUpload: () => problem(503, "PRODUCT_IMAGE_STORE_UNAVAILABLE"),
    })
    await choose(file("a.jpg"), file("b.jpg"))
    await waitFor(() =>
      expect(row("a.jpg")).toHaveTextContent(reasons.storeUnavailable)
    )
    expect(row("b.jpg")).toHaveTextContent(reasons.stopped)
    expect(state.uploads).toHaveLength(1)
    await user.type(textField("name"), " lon")
    await user.click(
      screen.getByRole("button", { name: t.products.form.saveEdit })
    )
    expect(await screen.findByText(t.products.form.saved)).toBeInTheDocument()
  })

  it("người khác thêm ảnh làm đủ 8 giữa chừng → dừng, tải lại ảnh", async () => {
    const { choose, find } = await open(
      {
        onUpload: (_name, n) => {
          if (n === 1) find(5)!.images.push(makeImage(91, 7), makeImage(92, 8))
          return undefined
        },
      },
      { images: 6 }
    )
    await choose(file("a.jpg"), file("b.jpg"))
    await waitFor(() =>
      expect(row("a.jpg")).toHaveTextContent(reasons.limitReached)
    )
    expect(row("b.jpg")).toHaveTextContent(reasons.stopped)
    await waitFor(() => expect(grid()).toHaveLength(8))
  })

  it("sản phẩm bị xoá khi đang tải → cả trang báo, dừng tệp sau", async () => {
    const { choose, state } = await open({
      onUpload: () => {
        state.products = []
        return undefined
      },
    })
    await choose(file("a.jpg"), file("b.jpg"))
    expect(await screen.findByRole("alert")).toHaveTextContent(
      t.products.errors.notFound
    )
    expect(state.uploads).toHaveLength(1)
  })

  it("10. rời trang khi đang tải → hỏi; ở lại thì tải tiếp, bỏ đi thì dừng", async () => {
    const hold = createHold()
    const { user, choose, state, router } = await open({
      onUpload: async () => {
        await hold.wait()
        return undefined
      },
    })
    await choose(file("a.jpg"), file("b.jpg"))
    await waitFor(() => expect(state.uploads).toHaveLength(1))
    await user.click(screen.getByRole("link", { name: t.nav.categories }))
    const dialog = await screen.findByRole("alertdialog")
    expect(dialog).toHaveTextContent(t.products.form.leaveUploads)
    await user.click(
      within(dialog).getByRole("button", { name: t.common.discard.keep })
    )
    expect(row("a.jpg")).toBeInTheDocument()

    await user.click(screen.getByRole("link", { name: t.nav.categories }))
    await user.click(
      await screen.findByRole("button", { name: t.common.discard.confirm })
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/categories")
    )
    // Địa chỉ đổi trước khi React gỡ trang cũ: chờ trang cũ mất hẳn mới cho máy chủ trả lời.
    await waitFor(() =>
      expect(
        screen.queryByRole("list", { name: texts.uploadList, hidden: true })
      ).not.toBeInTheDocument()
    )
    hold.release()
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(state.uploads).toHaveLength(1)
  })

  it("11. luôn nhắc về vị trí chụp trong ảnh; chọn lại đúng tệp vừa bỏ vẫn nhận", async () => {
    const { choose, state } = await open()
    expect(screen.getByText(texts.locationHint)).toBeInTheDocument()
    const same = file("a.jpg")
    await choose(same)
    await waitFor(() => expect(grid()).toHaveLength(1))
    await choose(same)
    await waitFor(() => expect(grid()).toHaveLength(2))
    expect(state.uploads).toEqual(["a.jpg", "a.jpg"])
  })

  it("lưu thông tin trong lúc đang tải ảnh → ảnh vừa thêm không biến mất", async () => {
    const hold = createHold()
    const { user, choose } = await open({
      onPut: async () => {
        await hold.wait()
        return HttpResponse.json(
          makeProduct({ id: 5, name: "Coca lon", version: 1 })
        )
      },
    })
    await user.type(textField("name"), " lon")
    await user.click(
      screen.getByRole("button", { name: t.products.form.saveEdit })
    )
    await choose(file("a.jpg"))
    await waitFor(() => expect(grid()).toHaveLength(1))
    hold.release()
    await screen.findByText(t.products.form.saved)
    expect(
      screen.getByRole("heading", { name: texts.title(1, 8) })
    ).toBeInTheDocument()
  })
})
