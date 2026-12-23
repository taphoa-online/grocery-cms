import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { Label } from "@/components/ui/label"
import { t } from "@/locales"

import { PasswordInput } from "./password-input"

function Form({
  signal,
  onSubmit = vi.fn(),
}: {
  signal?: number
  onSubmit?: () => void
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <Label htmlFor="pw">Mat khau</Label>
      <PasswordInput id="pw" defaultValue="bi-mat" concealSignal={signal} />
    </form>
  )
}

const input = () => screen.getByLabelText("Mat khau")

describe("PasswordInput", () => {
  it("mặc định che, nút 'Hiện mật khẩu' chưa nhấn", () => {
    render(<Form />)
    expect(input()).toHaveAttribute("type", "password")
    expect(
      screen.getByRole("button", { name: t.auth.passwordToggle.show })
    ).toHaveAttribute("aria-pressed", "false")
  })

  it("bấm nút → hiện chữ, nhãn 'Ẩn mật khẩu', aria-pressed; bấm lại → che", async () => {
    const user = userEvent.setup()
    render(<Form />)

    await user.click(
      screen.getByRole("button", { name: t.auth.passwordToggle.show })
    )
    expect(input()).toHaveAttribute("type", "text")
    const hide = screen.getByRole("button", {
      name: t.auth.passwordToggle.hide,
    })
    expect(hide).toHaveAttribute("aria-pressed", "true")

    await user.click(hide)
    expect(input()).toHaveAttribute("type", "password")
  })

  it("nút không gửi form", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<Form onSubmit={onSubmit} />)

    await user.click(
      screen.getByRole("button", { name: t.auth.passwordToggle.show })
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("đổi concealSignal → quay về che", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Form signal={0} />)
    await user.click(
      screen.getByRole("button", { name: t.auth.passwordToggle.show })
    )
    expect(input()).toHaveAttribute("type", "text")

    rerender(<Form signal={1} />)
    expect(input()).toHaveAttribute("type", "password")
  })

  it("disabled → khoá cả ô và nút", () => {
    render(<PasswordInput aria-label="pw" disabled />)
    expect(screen.getByLabelText("pw")).toBeDisabled()
    expect(
      screen.getByRole("button", { name: t.auth.passwordToggle.show })
    ).toBeDisabled()
  })
})
