import { act, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { problem } from "@/features/categories/test/render-page"
import { t } from "@/locales"

import {
  fakeAuthServer,
  lockedResponse,
  type FakeAuthOptions,
} from "../test/fake-auth-server"
import { createHold } from "../test/hold"
import { renderWithAuth } from "../test/render-with-auth"

const c = t.auth.changePassword
const f = t.auth.fieldErrors

const current = () => screen.getByLabelText(c.currentPassword)
const next = () => screen.getByLabelText(c.newPassword)
const confirm = () => screen.getByLabelText(c.confirmPassword)
const submit = () => screen.getByRole("button", { name: c.submit })

function setup(options: FakeAuthOptions = {}) {
  const auth = fakeAuthServer({ signedIn: true, ...options })
  const view = renderWithAuth({ path: "/account/password" })
  return { user: userEvent.setup(), auth, ...view }
}

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  values: [string, string, string]
) {
  await user.type(await screen.findByLabelText(c.currentPassword), values[0])
  await user.type(next(), values[1])
  await user.type(confirm(), values[2])
}

const VALID: [string, string, string] = [
  "matkhau-dung",
  "matkhau-moi",
  "matkhau-moi",
]

afterEach(() => {
  vi.useRealTimers()
})

describe("Đổi mật khẩu — US5", () => {
  it("1, 8. thành công → toast, xoá ba ô, ô quay về che, vẫn đăng nhập", async () => {
    const { user, auth, session } = setup()
    await fill(user, VALID)
    await user.click(
      screen.getAllByRole("button", { name: t.auth.passwordToggle.show })[1]
    )
    expect(next()).toHaveAttribute("type", "text")
    await user.click(submit())

    expect(await screen.findByText(c.success)).toBeInTheDocument()
    for (const input of [current(), next(), confirm()]) {
      expect(input).toHaveValue("")
      expect(input).toHaveAttribute("type", "password")
    }
    expect(auth.state.passwords).toEqual([
      { currentPassword: "matkhau-dung", newPassword: "matkhau-moi" },
    ])
    expect(session.getSnapshot().status).toBe("signed-in")
  })

  it("2. sai mật khẩu hiện tại → lỗi, xoá + focus ô đó, giữ mật khẩu mới", async () => {
    const { user } = setup()
    await fill(user, ["sai", "matkhau-moi", "matkhau-moi"])
    await user.click(submit())

    await waitFor(() =>
      expect(current()).toHaveAccessibleDescription(f.currentPasswordIncorrect)
    )
    await waitFor(() => expect(current()).toHaveFocus())
    expect(current()).toHaveValue("")
    expect(next()).toHaveValue("matkhau-moi")
  })

  it("3. trùng mật khẩu cũ → lỗi dưới ô mật khẩu mới", async () => {
    const { user } = setup()
    await fill(user, ["matkhau-dung", "matkhau-dung", "matkhau-dung"])
    await user.click(submit())

    await waitFor(() =>
      expect(next()).toHaveAccessibleDescription(
        `${f.passwordUnchanged} ${c.newPasswordHint}`
      )
    )
    await waitFor(() => expect(next()).toHaveFocus())
  })

  it.each([
    ["ngan", f.newPasswordTooShort],
    ["a".repeat(129), f.passwordTooLong],
  ])(
    "4. mật khẩu mới sai độ dài → lỗi ngay, không gửi",
    async (value, text) => {
      const { user, auth } = setup()
      await fill(user, ["matkhau-dung", value, value])
      await user.click(submit())

      expect(next()).toHaveAccessibleDescription(`${text} ${c.newPasswordHint}`)
      expect(next()).toHaveFocus()
      expect(auth.state.passwords).toEqual([])
    }
  )

  it("5. tạm khoá → banner có giờ, khoá nút tới giờ, vẫn đăng nhập", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(Date.UTC(2026, 11, 23, 8, 15))
    fakeAuthServer({ signedIn: true, onPassword: () => lockedResponse("900") })
    const { session } = renderWithAuth({ path: "/account/password" })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await fill(user, ["sai", "matkhau-moi", "matkhau-moi"])
    await user.click(submit())

    const text = t.auth.errors.passwordLockedUntil("15:30")
    expect(await screen.findByText(text)).toBeInTheDocument()
    expect(submit()).toBeDisabled()
    expect(current()).toHaveValue("")
    expect(session.getSnapshot().status).toBe("signed-in")

    await act(() => vi.advanceTimersByTimeAsync(901_000))
    expect(submit()).toBeEnabled()
    expect(screen.queryByText(text)).not.toBeInTheDocument()
  })

  it("6. nhập lại không khớp → lỗi dưới ô nhập lại, không gửi", async () => {
    const { user, auth } = setup()
    await fill(user, ["matkhau-dung", "matkhau-moi", "matkhau-khac"])
    await user.click(submit())

    expect(confirm()).toHaveAccessibleDescription(f.mismatch)
    expect(confirm()).toHaveFocus()
    expect(auth.state.passwords).toEqual([])
  })

  it("7. đang gửi → khoá nút, không gửi trùng", async () => {
    const hold = createHold()
    const { user, auth } = setup({ holdPassword: hold.wait })
    await fill(user, VALID)
    await user.click(submit())

    const busy = await screen.findByRole("button", { name: c.submitting })
    expect(busy).toBeDisabled()
    await user.click(busy)
    hold.release()

    await screen.findByText(c.success)
    expect(auth.state.passwords).toHaveLength(1)
  })

  it("9. thẻ hết hạn đúng lúc gửi → tự gia hạn rồi gửi lại, không thấy lỗi", async () => {
    const { user, auth } = setup()
    await fill(user, VALID)
    await waitFor(() => expect(auth.state.mes).toBe(1))
    auth.expireTokens()
    await user.click(submit())

    expect(await screen.findByText(c.success)).toBeInTheDocument()
    expect(auth.state.refreshes).toBe(1)
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("không đủ quyền → banner danger + mã tra cứu", async () => {
    const { user } = setup({
      onPassword: () => problem(403, "AUTH_FORBIDDEN", "trace-403"),
    })
    await fill(user, VALID)
    await user.click(submit())

    const alert = await screen.findByRole("alert")
    expect(alert).toHaveTextContent(t.errors.byCode.AUTH_FORBIDDEN)
    expect(alert).toHaveTextContent(t.common.traceId("trace-403"))
  })
})
