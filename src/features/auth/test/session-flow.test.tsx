import { act, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { makeRoot } from "@/features/categories/test/category-fixtures"
import {
  fakeCategoryServer,
  problem,
  TREE_URL,
} from "@/features/categories/test/render-page"
import { t } from "@/locales"
import { server } from "@/test/msw-server"

import type { AuthState } from "../lib/auth-state"
import { fakeAuthServer } from "./fake-auth-server"
import { createHold } from "./hold"
import { renderWithAuth } from "./render-with-auth"

const restoring: AuthState = { status: "restoring" }
const tree = () => [makeRoot({ id: 1, name: "Banh keo", version: 1 })]
const waiting = () => screen.queryByRole("status", { name: t.auth.restoring })
const loginTitle = () =>
  screen.queryByRole("heading", { level: 1, name: t.auth.login.title })
const toasts = () => document.querySelectorAll("[data-sonner-toast]")

/** API danh mục kiểm thẻ như backend; trả undefined → rơi xuống handler của máy chủ danh mục giả. */
function requireToken(auth: ReturnType<typeof fakeAuthServer>) {
  const guard = ({ request }: { request: Request }) =>
    auth.authorized(request)
      ? undefined
      : problem(401, "AUTH_TOKEN_EXPIRED", "trace-401")
  server.use(http.all(TREE_URL, guard), http.all(`${TREE_URL}/*`, guard))
}

describe("Khôi phục đăng nhập khi mở CMS — US2", () => {
  it("có phiên, mở /categories → màn hình chờ rồi vào thẳng, không nháy trang đăng nhập", async () => {
    const hold = createHold()
    const auth = fakeAuthServer({ signedIn: true, holdRefresh: hold.wait })
    fakeCategoryServer(tree())
    requireToken(auth)
    const { session, router } = renderWithAuth({
      path: "/categories",
      initialState: restoring,
    })
    void session.restore()

    expect(waiting()).toBeInTheDocument()
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
    hold.release()

    expect(
      await screen.findByRole("button", { name: "Banh keo" })
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/categories")
    expect(router.state.historyAction).toBe("POP")
  })

  it("mở /login lúc đang khôi phục → chỉ màn hình chờ, không có form", async () => {
    const hold = createHold()
    fakeAuthServer({ holdRefresh: hold.wait })
    const { session } = renderWithAuth({
      path: "/login",
      initialState: restoring,
    })
    void session.restore()

    expect(waiting()).toBeInTheDocument()
    expect(screen.queryByLabelText(t.auth.login.email)).not.toBeInTheDocument()
    hold.release()
    await waitFor(() => expect(loginTitle()).toBeInTheDocument())
  })

  it("không có phiên → trang đăng nhập, không thông báo", async () => {
    fakeAuthServer()
    const { session } = renderWithAuth({ initialState: restoring })
    void session.restore()

    await waitFor(() => expect(loginTitle()).toBeInTheDocument())
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("phiên đã hết hạn → trang đăng nhập có thông báo hết phiên", async () => {
    fakeAuthServer().expireSession()
    const { session } = renderWithAuth({ initialState: restoring })
    void session.restore()

    expect(
      await screen.findByText(t.auth.notices.sessionExpired)
    ).toBeInTheDocument()
  })

  it("máy chủ lỗi → màn hình mất kết nối; Thử lại gọi lại /refresh rồi vào", async () => {
    const user = userEvent.setup()
    const auth = fakeAuthServer({
      signedIn: true,
      onRefresh: (n) =>
        n === 1 ? problem(503, "INTERNAL_ERROR", "trace-503") : undefined,
    })
    const { session } = renderWithAuth({ initialState: restoring })
    void session.restore()

    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(t.auth.unreachable.title)
    expect(alert).toHaveTextContent(t.common.traceId("trace-503"))
    expect(loginTitle()).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: t.common.retry }))
    expect(
      await screen.findByRole("heading", { level: 1, name: t.dashboard.title })
    ).toBeInTheDocument()
    expect(auth.state.refreshes).toBe(2)
  })
})

describe("Thẻ hết hạn khi đang dùng — US2", () => {
  it("thẻ hết hạn ở request đầu → gia hạn đúng một lần, cây hiện, không toast", async () => {
    const auth = fakeAuthServer({ signedIn: true })
    fakeCategoryServer(tree())
    requireToken(auth)
    auth.expireTokens()
    renderWithAuth({ path: "/categories" })

    expect(
      await screen.findByRole("button", { name: "Banh keo" })
    ).toBeInTheDocument()
    expect(auth.state.refreshes).toBe(1)
    expect(toasts()).toHaveLength(0)
  })

  it("hết phiên khi đang mở khung sửa → trang đăng nhập, không toast; đăng nhập lại về /categories", async () => {
    const user = userEvent.setup()
    const auth = fakeAuthServer({ signedIn: true })
    const categories = fakeCategoryServer(tree())
    requireToken(auth)
    const { router } = renderWithAuth({ path: "/categories" })

    await user.click(await screen.findByRole("button", { name: "Banh keo" }))
    await screen.findByRole("dialog")
    const name = screen.getByRole("textbox", { name: t.categories.form.name })
    await user.type(name, " moi")
    const save = screen.getByRole("button", {
      name: t.categories.form.saveEdit,
    })
    act(() => auth.expireSession())
    await user.click(save)

    expect(
      await screen.findByText(t.auth.notices.sessionExpired)
    ).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(toasts()).toHaveLength(0)
    expect(categories.puts).toEqual([])

    await user.type(screen.getByLabelText(t.auth.login.email), "an@taphoa.vn")
    await user.type(
      screen.getByLabelText(t.auth.login.password),
      "matkhau-dung{Enter}"
    )
    expect(
      await screen.findByRole("button", { name: "Banh keo" })
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/categories")
  })

  it("tải Danh mục nhận AUTH_FORBIDDEN → câu không đủ quyền, không gia hạn, không đăng xuất", async () => {
    const auth = fakeAuthServer({ signedIn: true })
    server.use(
      http.get(TREE_URL, () => problem(403, "AUTH_FORBIDDEN", "trace-403"))
    )
    const { session } = renderWithAuth({ path: "/categories" })

    expect(
      await screen.findByText(t.errors.byCode.AUTH_FORBIDDEN)
    ).toBeInTheDocument()
    expect(auth.state.refreshes).toBe(0)
    expect(session.getSnapshot().status).toBe("signed-in")
  })

  it("lưu Danh mục nhận AUTH_FORBIDDEN → câu không đủ quyền, vẫn đăng nhập", async () => {
    const user = userEvent.setup()
    fakeAuthServer({ signedIn: true })
    fakeCategoryServer(tree(), {
      onPut: () => problem(403, "AUTH_FORBIDDEN", "trace-403"),
    })
    const { session } = renderWithAuth({ path: "/categories" })

    await user.click(await screen.findByRole("button", { name: "Banh keo" }))
    await user.type(
      await screen.findByRole("textbox", { name: t.categories.form.name }),
      " moi"
    )
    await user.click(
      screen.getByRole("button", { name: t.categories.form.saveEdit })
    )

    expect(
      await screen.findByText(t.errors.byCode.AUTH_FORBIDDEN)
    ).toBeInTheDocument()
    expect(toasts()).toHaveLength(1)
    expect(session.getSnapshot().status).toBe("signed-in")
  })

  it("gia hạn lỗi mạng → lỗi tải như cũ, không đăng xuất", async () => {
    const auth = fakeAuthServer({
      signedIn: true,
      onRefresh: () => HttpResponse.error() as Response,
    })
    fakeCategoryServer(tree())
    requireToken(auth)
    auth.expireTokens()
    const { session } = renderWithAuth({ path: "/categories" })

    expect(await screen.findByRole("alert")).toBeInTheDocument()
    expect(loginTitle()).not.toBeInTheDocument()
    expect(session.getSnapshot().status).toBe("signed-in")
  })
})
