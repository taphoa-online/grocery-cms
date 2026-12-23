import { act, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { t } from "@/locales"

import { fakeAuthServer, lockedResponse } from "../test/fake-auth-server"
import { renderWithAuth } from "../test/render-with-auth"

const l = t.auth.login
const e = t.auth.errors

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  // 15:15 giờ Việt Nam.
  vi.setSystemTime(Date.UTC(2026, 11, 23, 8, 15))
})
afterEach(() => {
  vi.useRealTimers()
})

const email = () => screen.getByLabelText(l.email)
const password = () => screen.getByLabelText(l.password)
const submit = () => screen.getByRole("button", { name: l.submit })

async function submitLocked(retryAfter?: string) {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const auth = fakeAuthServer({ onLogin: () => lockedResponse(retryAfter) })
  renderWithAuth({
    path: "/login",
    initialState: { status: "signed-out", reason: "none" },
  })
  await user.type(await screen.findByLabelText(l.email), "an@taphoa.vn")
  await user.type(password(), "sai")
  await user.click(submit())
  return { user, auth }
}

describe("Tạm khoá đăng nhập — US4", () => {
  it("1, 5. có Retry-After → banner giờ Việt Nam (không lấy giờ trong detail), khoá nút, xoá mật khẩu", async () => {
    await submitLocked("900")

    const text = await screen.findByText(e.loginLockedUntil("15:30"))
    expect(text).toBeInTheDocument()
    expect(screen.queryByText(/23:59/)).not.toBeInTheDocument()
    expect(submit()).toBeDisabled()
    expect(password()).toHaveValue("")
    expect(email()).toHaveValue("an@taphoa.vn")
  })

  it("2. tới giờ → nút tự mở, banner biến mất", async () => {
    await submitLocked("900")
    await screen.findByText(e.loginLockedUntil("15:30"))

    await act(() => vi.advanceTimersByTimeAsync(890_000))
    expect(submit()).toBeDisabled()

    await act(() => vi.advanceTimersByTimeAsync(11_000))
    expect(submit()).toBeEnabled()
    expect(
      screen.queryByText(e.loginLockedUntil("15:30"))
    ).not.toBeInTheDocument()
  })

  it("3. sửa sang email khác → nút mở, banner ẩn; gõ lại email cũ → khoá lại", async () => {
    const { user } = await submitLocked("900")
    await screen.findByText(e.loginLockedUntil("15:30"))

    await user.type(email(), "x")
    expect(submit()).toBeEnabled()
    expect(
      screen.queryByText(e.loginLockedUntil("15:30"))
    ).not.toBeInTheDocument()

    await user.type(email(), "{Backspace}")
    expect(submit()).toBeDisabled()
  })

  it("đang khoá mà bấm Enter → không gửi", async () => {
    const { user, auth } = await submitLocked("900")
    await screen.findByText(e.loginLockedUntil("15:30"))

    await user.type(password(), "sai{Enter}")
    expect(auth.state.logins).toHaveLength(1)
  })

  it.each([undefined, "Wed, 23 Dec 2026 08:30:00 GMT"])(
    "4. Retry-After = %s → báo khoá không có giờ, không khoá nút",
    async (retryAfter) => {
      await submitLocked(retryAfter)

      expect(await screen.findByText(e.loginLocked)).toBeInTheDocument()
      await waitFor(() => expect(submit()).toBeEnabled())
    }
  )
})
