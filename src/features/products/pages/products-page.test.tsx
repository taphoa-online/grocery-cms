import { act, fireEvent, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { createHold } from "@/features/auth/test/hold"
import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import { fakeProductServer } from "../test/fake-product-server"
import { makeImage, makeProduct } from "../test/product-fixtures"
import { renderProducts, sampleCategories } from "../test/render-products"

const texts = t.products
const many = (n: number) =>
  Array.from({ length: n }, (_, i) => makeProduct({ id: n - i }))
const link = (name: string) => screen.findByRole("link", { name })
const rowOf = async (name: string) =>
  (await link(name)).closest("tr") as HTMLElement
const searchBox = () => screen.getByRole("searchbox")
const categorySelect = () =>
  screen.getByRole("combobox", { name: texts.filters.category })
const statusSelect = () =>
  screen.getByRole("combobox", { name: texts.filters.status })
const dataRows = () => screen.getAllByRole("row").slice(1)

describe("Danh sách sản phẩm — US1", () => {
  it("1. 57 sản phẩm: 20 dòng đầu, tổng số, 3 trang", async () => {
    fakeProductServer(many(57))
    renderProducts()

    await link("Product 57")
    expect(dataRows()).toHaveLength(20)
    expect(screen.getAllByText(texts.summary("57"))).not.toHaveLength(0)
    expect(screen.getByText(texts.range("1", "20", "57"))).toBeInTheDocument()
    const nav = screen.getByRole("navigation", {
      name: t.common.pagination.label,
    })
    expect(
      within(nav).getByRole("link", { name: t.common.pagination.page(3) })
    ).toBeInTheDocument()
  })

  it("dòng: ảnh, tên, SKU, danh mục, giá kèm đơn vị, tồn, hết hàng", async () => {
    fakeProductServer([
      makeProduct({
        id: 1,
        name: "Coca",
        price: 1234567,
        stock: { quantity: 1500 },
        images: [makeImage(3), makeImage(4, 1)],
      }),
      makeProduct({ id: 2, name: "Bia lon", stock: { quantity: 0 } }),
    ])
    renderProducts()

    const coca = await rowOf("Coca")
    expect(coca).toHaveTextContent("SP000001")
    expect(coca).toHaveTextContent("Nuoc ngot")
    expect(coca).toHaveTextContent(texts.pricePerUnit("1.234.567đ", "lon"))
    expect(coca).toHaveTextContent("1.500")
    expect(coca.querySelector("img")?.getAttribute("src")).toMatch(/image-3/)
    expect(coca).not.toHaveTextContent(texts.outOfStock)
    expect(await rowOf("Bia lon")).toHaveTextContent(texts.outOfStock)
  })

  it("2 + 4. tìm không dấu sau khi ngừng gõ, về trang 1, một request cho cả từ khoá", async () => {
    const user = userEvent.setup()
    const { state } = fakeProductServer([
      makeProduct({ id: 100, name: "Nước mắm Nam Ngư" }),
      ...many(50),
    ])
    const { router } = renderProducts("/products?page=2")
    await link("Product 20")

    await user.type(searchBox(), "nuoc mam")

    expect(await link("Nước mắm Nam Ngư")).toBeInTheDocument()
    expect(router.state.location.search).toBe("?q=nuoc+mam")
    expect(state.lists.map((q) => q.get("q")).filter(Boolean)).toEqual([
      "nuoc mam",
    ])
    expect(state.lists.at(-1)?.get("page")).toBe("1")
    expect(searchBox()).toHaveValue("nuoc mam")
  })

  it("Enter tìm ngay, không chờ", async () => {
    const user = userEvent.setup()
    fakeProductServer(many(3))
    const { router } = renderProducts()
    await link("Product 3")
    await user.type(searchBox(), "SP000002{Enter}")
    expect(router.state.location.search).toBe("?q=SP000002")
    await waitFor(() => expect(dataRows()).toHaveLength(1))
  })

  it("chọn trạng thái ngay sau khi gửi từ khoá, trang chưa kịp vẽ lại → giữ cả hai", async () => {
    const { state } = fakeProductServer(many(3), {
      categories: sampleCategories(),
    })
    const { router } = renderProducts("/products")
    await waitFor(() => expect(dataRows()).toHaveLength(3))
    fireEvent.change(searchBox(), { target: { value: "coca" } })
    // Cùng một act: React chưa vẽ lại giữa hai thao tác.
    act(() => {
      fireEvent.submit(screen.getByRole("search"))
      fireEvent.change(statusSelect(), { target: { value: "hidden" } })
    })
    await waitFor(() =>
      expect(router.state.location.search).toBe("?q=coca&status=hidden")
    )
    expect(state.lists.length).toBeGreaterThan(1)
  })

  it("3 + 5. lọc danh mục gốc gồm cả con, lọc trạng thái; mở lại đường dẫn vẫn đúng", async () => {
    const user = userEvent.setup()
    const products = [
      makeProduct({ id: 1, name: "Coca", categoryId: 1 }),
      makeProduct({ id: 2, name: "Tiger", categoryId: 2, visible: false }),
      makeProduct({ id: 3, name: "Muoi", categoryId: 20 }),
    ]
    fakeProductServer(products, { categories: sampleCategories() })
    const { router } = renderProducts()
    await link("Muoi")
    await waitFor(() => expect(categorySelect()).toBeEnabled())

    await user.selectOptions(categorySelect(), "10")
    await waitFor(() => expect(dataRows()).toHaveLength(2))
    await user.selectOptions(statusSelect(), "hidden")
    await waitFor(() => expect(dataRows()).toHaveLength(1))
    expect(router.state.location.search).toBe("?category=10&status=hidden")

    // Quay lại từng bước bằng nút của trình duyệt.
    await act(() => router.navigate(-1))
    await waitFor(() => expect(dataRows()).toHaveLength(2))
    expect(statusSelect()).toHaveValue("all")
  })

  it("5. mở đường dẫn có sẵn bộ lọc: các ô hiện đúng, link sửa mang theo bộ lọc", async () => {
    const user = userEvent.setup()
    fakeProductServer(
      Array.from({ length: 25 }, (_, i) =>
        makeProduct({
          id: i + 1,
          name: `Tiger ${i + 1}`,
          categoryId: 2,
          visible: false,
        })
      ),
      { categories: sampleCategories() }
    )
    const { router } = renderProducts(
      "/products?q=tiger&category=2&status=hidden&page=2"
    )
    const first = await link("Tiger 21")
    await waitFor(() => expect(categorySelect()).toHaveValue("2"))
    expect(searchBox()).toHaveValue("tiger")
    expect(statusSelect()).toHaveValue("hidden")

    await user.click(first)
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/products/21")
    )
    expect(router.state.location.state).toEqual({
      listSearch: "q=tiger&category=2&status=hidden&page=2",
    })
  })

  it("6. không khớp → nút Xoá bộ lọc (bỏ cả chữ gõ dở); chưa có sản phẩm → mời thêm", async () => {
    const user = userEvent.setup()
    fakeProductServer(many(2))
    const { router } = renderProducts("/products?q=khongco")
    expect(await screen.findByText(texts.noMatchTitle)).toBeInTheDocument()

    await user.type(searchBox(), "x")
    await user.click(
      screen.getAllByRole("button", { name: texts.filters.clear })[0]
    )
    await link("Product 2")
    expect(router.state.location.search).toBe("")
    expect(searchBox()).toHaveValue("")
  })

  it("6b. cửa hàng chưa có sản phẩm nào", async () => {
    fakeProductServer([])
    renderProducts()
    expect(await screen.findByText(texts.emptyTitle)).toBeInTheDocument()
    expect(screen.getAllByRole("link", { name: texts.add })).toHaveLength(1)
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument()
  })

  it("7. nhãn Ẩn theo danh mục kèm lý do; tự ẩn thì chỉ Đang ẩn", async () => {
    fakeProductServer(
      [
        makeProduct({ id: 1, name: "Coca", categoryId: 1 }),
        makeProduct({ id: 2, name: "Tiger", categoryId: 2 }),
        makeProduct({ id: 3, name: "Heineken", categoryId: 2, visible: false }),
      ],
      { categories: sampleCategories() }
    )
    renderProducts()
    const tiger = await rowOf("Tiger")
    await waitFor(() =>
      expect(tiger).toHaveTextContent(texts.visibility["hidden-by-category"])
    )
    expect(tiger).toHaveTextContent(texts.hiddenByCategoryHint("Bia"))
    expect(await rowOf("Coca")).toHaveTextContent(texts.visibility.visible)
    expect(await rowOf("Heineken")).toHaveTextContent(texts.visibility.hidden)
  })

  it("8. không tải được → câu lỗi, mã tra cứu, Thử lại", async () => {
    const user = userEvent.setup()
    fakeProductServer(many(1), {
      onList: (_q, n) =>
        n === 1 ? problem(500, "INTERNAL_ERROR", "trace-list") : undefined,
    })
    renderProducts()
    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(texts.errors.loadFailed)
    expect(alert).toHaveTextContent(t.common.traceId("trace-list"))
    await user.click(
      within(alert).getByRole("button", { name: t.common.retry })
    )
    expect(await link("Product 1")).toBeInTheDocument()
  })

  it("trang vượt trang cuối → tự về trang cuối còn dữ liệu", async () => {
    fakeProductServer(many(25))
    const { router } = renderProducts("/products?page=9")
    expect(await link("Product 5")).toBeInTheDocument()
    expect(router.state.location.search).toBe("?page=2")
    expect(screen.queryByText(texts.emptyTitle)).not.toBeInTheDocument()
  })

  it("đường dẫn sai giá trị → dùng mặc định", async () => {
    const { state } = fakeProductServer(many(2))
    renderProducts("/products?page=-1&status=abc&category=x")
    await link("Product 2")
    expect(state.lists[0].toString()).toBe("page=1&size=20")
  })

  it("danh mục đang lọc đã bị xoá → báo rõ, xoá bộ lọc được", async () => {
    fakeProductServer(many(2), { categories: sampleCategories() })
    renderProducts("/products?category=999")
    expect(
      await screen.findByText(texts.filters.categoryMissing)
    ).toBeInTheDocument()
    expect(await screen.findByText(texts.noMatchTitle)).toBeInTheDocument()
  })

  it("không tải được cây danh mục → khoá lọc kèm lý do, danh sách vẫn dùng được, thử lại", async () => {
    const user = userEvent.setup()
    fakeProductServer([makeProduct({ id: 1, categoryId: 2 })], {
      categories: sampleCategories(),
      onCategories: (n) =>
        n === 1 ? problem(500, "INTERNAL_ERROR") : undefined,
    })
    renderProducts()
    const row = await rowOf("Product 1")
    const note = await screen.findByText(texts.filters.categoriesFailed)
    expect(categorySelect()).toBeDisabled()
    expect(row).toHaveTextContent(texts.visibility.visible)

    await user.click(within(note).getByRole("button", { name: t.common.retry }))
    await waitFor(() => expect(categorySelect()).toBeEnabled())
    expect(row).toHaveTextContent(texts.visibility["hidden-by-category"])
  })

  it("kết quả từ khoá cũ về sau không đè kết quả từ khoá mới", async () => {
    const user = userEvent.setup()
    const slow = createHold()
    fakeProductServer(
      [
        makeProduct({ id: 1, name: "Bia" }),
        makeProduct({ id: 2, name: "Bia Tiger" }),
      ],
      {
        onList: async (q) => {
          if (q.get("q") === "bia") await slow.wait()
          return undefined
        },
      }
    )
    renderProducts()
    await link("Bia")
    await user.type(searchBox(), "bia{Enter}")
    await user.type(searchBox(), " tiger{Enter}")
    await waitFor(() => expect(dataRows()).toHaveLength(1))
    slow.release()
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(dataRows()).toHaveLength(1)
    expect(searchBox()).toHaveValue("bia tiger")
  })

  it("chuyển trang: giữ dữ liệu cũ, khoá bảng tới khi có trang mới", async () => {
    const user = userEvent.setup()
    const hold = createHold()
    fakeProductServer(many(25), {
      onList: async (q) => {
        if (q.get("page") === "2") await hold.wait()
        return undefined
      },
    })
    renderProducts()
    const old = await link("Product 25")
    await user.click(
      screen.getByRole("link", { name: t.common.pagination.page(2) })
    )
    expect(old).toBeInTheDocument()
    expect(old.closest("[inert]")).not.toBeNull()
    hold.release()
    const next = await link("Product 5")
    expect(next.closest("[inert]")).toBeNull()
  })

  it("mục Sản phẩm trên thanh bên đang chọn", async () => {
    fakeProductServer(many(1))
    renderProducts()
    await link("Product 1")
    expect(screen.getByRole("link", { name: t.nav.products })).toHaveAttribute(
      "aria-current",
      "page"
    )
  })
})
