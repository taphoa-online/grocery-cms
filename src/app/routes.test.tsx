import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { createMemoryRouter, type RouteObject } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, describe, expect, it, vi } from "vitest"

import { Providers } from "@/app/providers"
import { createQueryClient } from "@/app/query-client"
import { routes } from "@/app/routes"
import { AppShell } from "@/components/layout/app-shell"
import { ApiError } from "@/lib/api/api-error"
import { t } from "@/locales"
import { ErrorPage } from "@/pages/error-page"
import { API, server } from "@/test/msw-server"

function renderAt(path: string, routeList: RouteObject[] = routes) {
  const router = createMemoryRouter(routeList, { initialEntries: [path] })
  render(
    <Providers client={createQueryClient()}>
      <RouterProvider router={router} />
    </Providers>
  )
  return router
}

const nav = () => screen.getByRole("navigation", { name: t.nav.label })
const navLink = (name: string) => within(nav()).getByRole("link", { name })

afterEach(() => {
  vi.restoreAllMocks()
})

describe("điều hướng", () => {
  it("/ là trang Tổng quan, chỉ mục Tổng quan đang chọn", async () => {
    renderAt("/")

    expect(
      await screen.findByRole("heading", { level: 1, name: t.dashboard.title })
    ).toBeInTheDocument()
    expect(navLink(t.nav.dashboard)).toHaveAttribute("aria-current", "page")
    expect(navLink(t.nav.categories)).not.toHaveAttribute("aria-current")
  })

  it("/categories: mục Danh mục đang chọn, Tổng quan không sáng theo", async () => {
    server.use(http.get(`${API}/admin/categories`, () => HttpResponse.json([])))
    renderAt("/categories")

    expect(
      await screen.findByRole("heading", { level: 1, name: t.categories.title })
    ).toBeInTheDocument()
    expect(navLink(t.nav.categories)).toHaveAttribute("aria-current", "page")
    expect(navLink(t.nav.dashboard)).not.toHaveAttribute("aria-current")
  })

  it("bấm nút trên Tổng quan đi tới Danh mục", async () => {
    const router = renderAt("/")

    await userEvent.click(
      await screen.findByRole("link", { name: t.dashboard.goToCategories })
    )

    expect(router.state.location.pathname).toBe("/categories")
  })

  it("đường dẫn lạ → trang 404, vẫn còn thanh bên", async () => {
    renderAt("/khong-ton-tai")

    expect(
      await screen.findByRole("heading", { level: 1, name: t.notFound.title })
    ).toBeInTheDocument()
    expect(nav()).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: t.notFound.backHome })
    ).toHaveAttribute("href", "/")
  })

  it("có vùng main và link bỏ qua tới nội dung là phần tử đầu tiên nhận focus", async () => {
    renderAt("/")
    await screen.findByRole("main")

    await userEvent.tab()

    const skip = screen.getByRole("link", { name: t.nav.skipToContent })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute("href", "#main")
  })
})

describe("trang lỗi", () => {
  const routesThatThrow = (error: unknown): RouteObject[] => [
    {
      path: "/",
      Component: AppShell,
      ErrorBoundary: ErrorPage,
      children: [
        {
          ErrorBoundary: ErrorPage,
          children: [
            {
              index: true,
              Component: () => {
                throw error
              },
            },
          ],
        },
      ],
    },
  ]

  it("trang ném lỗi → trang lỗi tiếng Việt, không lộ câu lỗi kỹ thuật, còn thanh bên", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    renderAt("/", routesThatThrow(new TypeError("secret internals")))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      t.errorPage.title
    )
    expect(screen.queryByText(/secret internals/)).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: t.errorPage.reload })
    ).toBeInTheDocument()
    expect(nav()).toBeInTheDocument()
  })

  it("lỗi API → hiện mã tra cứu", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const error = new ApiError({
      status: 500,
      code: "INTERNAL_ERROR",
      title: null,
      detail: null,
      fieldErrors: [],
      traceId: "4f1c-trace",
    })
    renderAt("/", routesThatThrow(error))

    expect(
      await screen.findByText(t.errorPage.traceId("4f1c-trace"))
    ).toBeInTheDocument()
  })
})
