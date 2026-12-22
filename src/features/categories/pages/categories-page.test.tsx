import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { delay, http, HttpResponse } from "msw"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { Providers } from "@/app/providers"
import { createQueryClient } from "@/app/query-client"
import { TooltipProvider } from "@/components/ui/tooltip"
import { t } from "@/locales"
import { API, server } from "@/test/msw-server"

import { makeRoot } from "../test/category-fixtures"
import { CategoriesPage } from "./categories-page"

const TREE_URL = `${API}/admin/categories`

function renderPage() {
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { retry: false } })
  render(
    <Providers client={client}>
      <TooltipProvider delayDuration={0}>
        <CategoriesPage />
      </TooltipProvider>
    </Providers>
  )
}

const table = () =>
  screen.findByRole("table", { name: t.categories.tableLabel })

/** Tên ở ô thứ hai của mỗi dòng thân bảng (ô đầu là tay nắm kéo). */
async function rowNames() {
  const rows = within(await table())
    .getAllByRole("row")
    .slice(1)
  return rows.map((r) => within(r).getAllByRole("cell")[1].textContent)
}

function rowOf(name: string) {
  return screen.getByText(name).closest("tr") as HTMLElement
}

const sample = [
  makeRoot(
    {
      id: 1,
      name: "Đồ uống",
      slug: "do-uong",
      updatedAt: "2026-12-22T02:30:00Z",
    },
    [
      { id: 11, name: "Nước ngọt", slug: "nuoc-ngot" },
      { id: 12, name: "Bia", slug: "bia", visible: false },
      { id: 13, name: "Sữa", slug: "sua" },
    ]
  ),
  makeRoot({
    id: 2,
    name: "Gia vị",
    slug: "gia-vi",
    updatedAt: "2026-12-21T02:30:00Z",
  }),
  makeRoot({ id: 3, name: "Bánh kẹo", slug: "banh-keo", visible: false }, [
    { id: 31, name: "Kẹo", slug: "keo" },
  ]),
]

beforeEach(() => {
  // Chỉ giả Date để MSW và user-event vẫn chạy bằng hẹn giờ thật. 10:00 ngày 22/12 giờ VN.
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date("2026-12-22T03:00:00Z"))
})

afterEach(() => {
  vi.useRealTimers()
})

describe("CategoriesPage — US1 xem cây", () => {
  it("1. gốc rồi con theo thứ tự, bộ đếm n/50, đường dẫn, tóm tắt", async () => {
    server.use(http.get(TREE_URL, () => HttpResponse.json(sample)))
    renderPage()

    expect(await rowNames()).toEqual([
      "Đồ uống3/50",
      "Nước ngọt",
      "Bia",
      "Sữa",
      "Gia vị0/50",
      "Bánh kẹo1/50",
      "Kẹo",
    ])
    expect(
      within(rowOf("Đồ uống")).getByLabelText(
        t.categories.childCountLabel(3, 50)
      )
    ).toBeInTheDocument()
    expect(within(rowOf("Bia")).getByText("/bia")).toBeInTheDocument()
    // 7 danh mục, Bia + Bánh kẹo tự ẩn
    expect(screen.getByText(t.categories.summary(7, 500, 2))).toBeVisible()
  })

  it("2. gốc ẩn → Đang ẩn; con hiện của gốc ẩn → Ẩn theo danh mục cha + giải thích", async () => {
    server.use(http.get(TREE_URL, () => HttpResponse.json(sample)))
    renderPage()
    await table()

    expect(
      within(rowOf("Bánh kẹo")).getByText(t.categories.visibility.hidden)
    ).toBeInTheDocument()
    expect(
      within(rowOf("Nước ngọt")).getByText(t.categories.visibility.visible)
    ).toBeInTheDocument()

    const badge = within(rowOf("Kẹo")).getByText(
      t.categories.visibility["hidden-by-parent"]
    )
    // Giải thích đọc được cả khi không hover (chữ ẩn cho trình đọc màn hình)…
    expect(badge).toHaveTextContent(t.categories.hiddenByParentHint("Bánh kẹo"))
    // …và hiện tooltip khi focus bằng bàn phím.
    badge.focus()
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      t.categories.hiddenByParentHint("Bánh kẹo")
    )
  })

  it("3. chưa có danh mục → trạng thái rỗng + nút Thêm danh mục", async () => {
    server.use(http.get(TREE_URL, () => HttpResponse.json([])))
    renderPage()

    expect(
      await screen.findByRole("heading", { name: t.categories.emptyTitle })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: t.categories.add })
    ).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  it("4. lỗi tải → khối lỗi, mã tra cứu, Thử lại tải lại được", async () => {
    let calls = 0
    server.use(
      http.get(TREE_URL, () => {
        calls += 1
        return calls === 1
          ? HttpResponse.json(
              { code: "INTERNAL_ERROR", errors: [], traceId: "trace-503" },
              { status: 503 }
            )
          : HttpResponse.json(sample)
      })
    )
    renderPage()

    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(t.categories.errors.loadFailed)
    expect(alert).toHaveTextContent(t.common.traceId("trace-503"))

    await userEvent.click(
      within(alert).getByRole("button", { name: t.common.retry })
    )
    expect(await table()).toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("4b. mất mạng → khối lỗi, không có mã tra cứu từ server", async () => {
    server.use(http.get(TREE_URL, () => HttpResponse.error()))
    renderPage()

    expect(await screen.findByRole("alert")).toHaveTextContent(
      t.categories.errors.loadFailed
    )
  })

  it("5. đang tải lần đầu → skeleton hình bảng, không có bảng", async () => {
    server.use(
      http.get(TREE_URL, async () => {
        await delay("infinite")
        return HttpResponse.json([])
      })
    )
    renderPage()

    expect(
      screen.getByRole("status", { name: t.common.loading })
    ).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  it("6. thu gọn rồi mở lại một gốc; mặc định mở hết", async () => {
    server.use(http.get(TREE_URL, () => HttpResponse.json(sample)))
    renderPage()
    await table()

    const toggle = screen.getByRole("button", {
      name: t.categories.toggleChildren("Đồ uống"),
    })
    expect(toggle).toHaveAttribute("aria-expanded", "true")

    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByText("Nước ngọt")).not.toBeInTheDocument()
    expect(screen.getByText("Kẹo")).toBeInTheDocument()

    await userEvent.click(toggle)
    expect(screen.getByText("Nước ngọt")).toBeInTheDocument()
  })

  it("6b. gốc không có con thì không có nút mở/thu gọn", async () => {
    server.use(http.get(TREE_URL, () => HttpResponse.json(sample)))
    renderPage()
    await table()

    expect(
      screen.queryByRole("button", {
        name: t.categories.toggleChildren("Gia vị"),
      })
    ).not.toBeInTheDocument()
  })

  it("7. cột cập nhật theo giờ VN: hôm nay → giờ, hôm trước → ngày, focus thấy đầy đủ", async () => {
    server.use(http.get(TREE_URL, () => HttpResponse.json(sample)))
    renderPage()
    await table()

    const today = within(rowOf("Đồ uống")).getByText("09:30")
    expect(today).toHaveAttribute("datetime", "2026-12-22T02:30:00Z")
    expect(within(rowOf("Gia vị")).getByText("21/12")).toBeInTheDocument()

    today.focus()
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "09:30 22/12/2026"
    )
  })
})
