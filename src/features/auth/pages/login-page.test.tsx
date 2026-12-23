import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { fakeCategoryServer } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import type { AuthState } from "../lib/auth-state"
import { fakeAuthServer } from "../test/fake-auth-server"
import { createHold } from "../test/hold"
import { renderWithAuth } from "../test/render-with-auth"

const l = t.auth.login
const signedOut: AuthState = { status: "signed-out", reason: "none" }

const email = () => screen.findByLabelText(l.email)
const password = () => screen.getByLabelText(l.password)
const submit = () => screen.getByRole("button", { name: l.submit })

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  mail: string,
  pass: string
) {
  await user.type(await email(), mail)
  await user.type(password(), pass)
}

describe("Trang đăng nhập — US1", () => {
  it("1–2. bị đưa tới từ /categories → đăng nhập đúng thì về /categories", async () => {
    const user = userEvent.setup()
    fakeAuthServer()
    fakeCategoryServer([])
    const { router } = renderWithAuth({
      path: "/categories",
      initialState: signedOut,
    })

    await fill(user, "an@taphoa.vn", "matkhau-dung")
    expect(router.state.location.pathname).toBe("/login")
    await user.click(submit())

    expect(
      await screen.findByRole("heading", { level: 1, name: t.categories.title })
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/categories")
  })

  it("3. mở thẳng /login, gửi bằng Enter → về Tổng quan", async () => {
    const user = userEvent.setup()
    fakeAuthServer()
    const { router } = renderWithAuth({
      path: "/login",
      initialState: signedOut,
    })

    expect(await email()).toHaveFocus()
    await fill(user, "an@taphoa.vn", "matkhau-dung{Enter}")

    await screen.findByRole("heading", { level: 1, name: t.dashboard.title })
    expect(router.state.location.pathname).toBe("/")
  })

  it.each(["https://evil.example/x", "//evil.example", "/login"])(
    "4. returnTo=%s → về Tổng quan",
    async (target) => {
      const user = userEvent.setup()
      fakeAuthServer()
      const { router } = renderWithAuth({
        path: `/login?returnTo=${encodeURIComponent(target)}`,
        initialState: signedOut,
      })

      await fill(user, "an@taphoa.vn", "matkhau-dung{Enter}")

      await screen.findByRole("heading", { level: 1, name: t.dashboard.title })
      expect(router.state.location.pathname).toBe("/")
    }
  )

  it("5. sai mật khẩu → thông báo chung, xoá + focus ô mật khẩu, giữ email", async () => {
    const user = userEvent.setup()
    fakeAuthServer()
    const { router } = renderWithAuth({
      path: "/login",
      initialState: signedOut,
    })

    await fill(user, "an@taphoa.vn", "sai")
    await user.click(submit())

    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(t.auth.errors.invalidCredentials)
    expect(alert).toHaveTextContent(t.common.traceId("trace-login"))
    await waitFor(() => expect(password()).toHaveFocus())
    expect(password()).toHaveValue("")
    expect(await email()).toHaveValue("an@taphoa.vn")
    expect(router.state.location.pathname).toBe("/login")
  })

  it("6. bỏ trống → lỗi dưới từng ô, focus ô đầu, không gửi", async () => {
    const user = userEvent.setup()
    const auth = fakeAuthServer()
    renderWithAuth({ path: "/login", initialState: signedOut })

    await email()
    await user.click(submit())

    expect(await email()).toHaveAccessibleDescription(
      t.auth.fieldErrors.emailRequired
    )
    expect(password()).toHaveAccessibleDescription(
      t.auth.fieldErrors.passwordRequired
    )
    expect(await email()).toBeInvalid()
    expect(await email()).toHaveFocus()
    expect(auth.state.logins).toEqual([])
  })

  it("6. email sai định dạng → lỗi ô email; gõ lại thì lỗi tắt", async () => {
    const user = userEvent.setup()
    const auth = fakeAuthServer()
    renderWithAuth({ path: "/login", initialState: signedOut })

    await fill(user, "khong-phai-email", "x")
    await user.click(submit())
    expect(await email()).toHaveAccessibleDescription(
      t.auth.fieldErrors.emailInvalid
    )
    expect(auth.state.logins).toEqual([])

    await user.type(await email(), "@a")
    expect(await email()).not.toHaveAccessibleDescription()
  })

  it("lỗi theo ô từ máy chủ → gắn đúng ô và focus", async () => {
    const user = userEvent.setup()
    fakeAuthServer({
      onLogin: () =>
        HttpResponse.json(
          {
            code: "VALIDATION_FAILED",
            errors: [{ field: "email", reason: "EMAIL", message: "Sai email" }],
            traceId: "trace-v",
          },
          {
            status: 400,
            headers: { "content-type": "application/problem+json" },
          }
        ),
    })
    renderWithAuth({ path: "/login", initialState: signedOut })

    await fill(user, "a@b", "x")
    await user.click(submit())

    await waitFor(async () =>
      expect(await email()).toHaveAccessibleDescription("Sai email")
    )
    await waitFor(async () => expect(await email()).toHaveFocus())
  })

  it("7. đang gửi → nút 'Đang đăng nhập…' và các ô bị khoá, không gửi trùng", async () => {
    const user = userEvent.setup()
    const hold = createHold()
    const auth = fakeAuthServer({ holdLogin: hold.wait })
    renderWithAuth({ path: "/login", initialState: signedOut })

    await fill(user, "an@taphoa.vn", "matkhau-dung")
    await user.click(submit())

    const busy = await screen.findByRole("button", { name: l.submitting })
    expect(busy).toBeDisabled()
    expect(await email()).toBeDisabled()
    await user.click(busy)

    hold.release()
    await screen.findByRole("heading", { level: 1, name: t.dashboard.title })
    expect(auth.state.logins).toHaveLength(1)
  })

  it("8. đã đăng nhập mà mở /login → về returnTo, không tạo phiên mới", async () => {
    const auth = fakeAuthServer({ signedIn: true })
    fakeCategoryServer([])
    const { router } = renderWithAuth({ path: "/login?returnTo=%2Fcategories" })

    await screen.findByRole("heading", { level: 1, name: t.categories.title })
    expect(router.state.location.pathname).toBe("/categories")
    expect(auth.state.logins).toEqual([])
  })

  it("9. email cắt khoảng trắng, mật khẩu gửi nguyên văn", async () => {
    const user = userEvent.setup()
    const auth = fakeAuthServer({ password: " mat khau " })
    renderWithAuth({ path: "/login", initialState: signedOut })

    await fill(user, "An@TapHoa.vn", " mat khau ")
    await user.click(submit())

    await screen.findByRole("heading", { level: 1, name: t.dashboard.title })
    expect(auth.state.logins).toEqual([
      { email: "An@TapHoa.vn", password: " mat khau " },
    ])
  })

  it("mất mạng → banner câu có sẵn, vẫn giữ mật khẩu đã gõ", async () => {
    const user = userEvent.setup()
    fakeAuthServer({ onLogin: () => HttpResponse.error() as Response })
    renderWithAuth({ path: "/login", initialState: signedOut })

    await fill(user, "an@taphoa.vn", "matkhau-dung")
    await user.click(submit())

    expect(await screen.findByRole("alert")).toHaveTextContent(
      t.errors.byCode.NETWORK_ERROR
    )
    expect(password()).toHaveValue("matkhau-dung")
  })
})
