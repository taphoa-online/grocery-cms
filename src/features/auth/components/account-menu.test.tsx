import { act, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import { makeAccount, makeSession } from "../test/auth-fixtures"
import { fakeAuthServer, type FakeAuthOptions } from "../test/fake-auth-server"
import { createFakeChannelHub } from "../test/fake-channel"
import { createHold } from "../test/hold"
import { renderWithAuth } from "../test/render-with-auth"

const a = t.auth.account
const trigger = (name = "Nguyen An") =>
  screen.findByRole("button", { name: t.nav.account(name) })
const loginTitle = () =>
  screen.findByRole("heading", { level: 1, name: t.auth.login.title })

function setup(options: FakeAuthOptions = {}, path = "/") {
  const auth = fakeAuthServer({ signedIn: true, ...options })
  const hub = createFakeChannelHub()
  const view = renderWithAuth({ path, sessionDeps: { channel: hub.channel() } })
  return { user: userEvent.setup(), auth, hub, ...view }
}

describe("Khu vực tài khoản — US3", () => {
  it("1. hiện tên ngay; menu có email, Đổi mật khẩu, Đăng xuất", async () => {
    const { user } = setup()
    await user.click(await trigger())

    expect(await screen.findByText("an@taphoa.vn")).toBeInTheDocument()
    expect(
      screen.getByRole("menuitem", { name: a.changePassword })
    ).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: a.logout })).toBeInTheDocument()
  })

  it("2. tên đổi ở máy chủ → hiện tên mới từ /me", async () => {
    setup({ account: makeAccount({ displayName: "Ten Moi" }) })
    expect(await trigger("Ten Moi")).toBeInTheDocument()
  })

  it("tên rỗng → hiện email", async () => {
    const account = makeAccount({ displayName: "" })
    fakeAuthServer({ signedIn: true, account })
    renderWithAuth({
      initialState: { status: "signed-in", session: makeSession({ account }) },
    })
    expect(await trigger("an@taphoa.vn")).toBeInTheDocument()
  })

  it("tên dài → title đầy đủ", async () => {
    const displayName = "Nguyen ".repeat(20).trim()
    setup({ account: makeAccount({ displayName }) })
    expect(await trigger(displayName)).toHaveAttribute("title", displayName)
  })

  it("mục Đổi mật khẩu mở trang đổi mật khẩu", async () => {
    const { user, router } = setup()
    await user.click(await trigger())
    await user.click(
      await screen.findByRole("menuitem", { name: a.changePassword })
    )
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: t.auth.changePassword.title,
      })
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/account/password")
  })

  it("3, 5. đăng xuất → thu hồi phiên, xoá cache, về /login không returnTo, Quay lại vẫn bị chặn", async () => {
    const { user, auth, router, client, session } = setup({}, "/khong-co")
    client.setQueryData(["categories", "tree"], [])
    await user.click(await trigger())
    await user.click(await screen.findByRole("menuitem", { name: a.logout }))

    await loginTitle()
    expect(screen.getByRole("status")).toHaveTextContent(
      t.auth.notices.loggedOut
    )
    expect(router.state.location.pathname).toBe("/login")
    expect(router.state.location.search).toBe("")
    expect(auth.state.logouts).toBe(1)
    expect(session.getAccessToken()).toBeNull()
    expect(client.getQueryData(["categories", "tree"])).toBeUndefined()

    await act(() => router.navigate("/"))
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"))
    expect(await loginTitle()).toBeInTheDocument()
    expect(
      screen.queryByRole("heading", { name: t.dashboard.title })
    ).not.toBeInTheDocument()
  })

  it("đang đăng xuất → mục bị khoá, chỉ gọi một lần", async () => {
    const hold = createHold()
    const { user, auth } = setup({ holdLogout: hold.wait })
    await user.click(await trigger())
    await user.click(await screen.findByRole("menuitem", { name: a.logout }))

    const busy = await screen.findByRole("menuitem", { name: a.loggingOut })
    expect(busy).toHaveAttribute("aria-disabled", "true")

    hold.release()
    await loginTitle()
    expect(auth.state.logouts).toBe(1)
  })

  it("4. /logout lỗi → vẫn về trang đăng nhập", async () => {
    const { user } = setup({
      onLogout: () => problem(500, "INTERNAL_ERROR", "trace-out"),
    })
    await user.click(await trigger())
    await user.click(await screen.findByRole("menuitem", { name: a.logout }))
    expect(await loginTitle()).toBeInTheDocument()
  })

  it("6. tab khác đăng xuất → về trang đăng nhập, không gọi máy chủ", async () => {
    const { hub, auth } = setup()
    await trigger()
    hub.channel().post({ type: "logout" })

    await loginTitle()
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        t.auth.notices.loggedOut
      )
    )
    expect(auth.state.logouts).toBe(0)
  })
})
