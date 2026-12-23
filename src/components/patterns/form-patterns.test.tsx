import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { CharCounter } from "@/components/patterns/char-counter"
import { DiscardDialog } from "@/components/patterns/discard-dialog"
import { t } from "@/locales"

describe("CharCounter", () => {
  it.each([
    [100, "text-ink-2"],
    [101, "text-danger-fg"],
  ])("%i/100: có nhãn đọc, vượt giới hạn thì đổi màu", (count, color) => {
    render(<CharCounter id="c" count={count} max={100} />)
    const counter = screen.getByLabelText(t.common.counterLabel(count, 100))
    expect(counter).toHaveTextContent(t.common.counter(count, 100))
    expect(counter).toHaveClass(color)
  })
})

describe("DiscardDialog", () => {
  const setup = (description?: string) => {
    const onKeep = vi.fn()
    const onDiscard = vi.fn()
    render(
      <DiscardDialog
        open
        description={description}
        onKeep={onKeep}
        onDiscard={onDiscard}
      />
    )
    return { onKeep, onDiscard }
  }

  it("focus ở Tiếp tục sửa; Esc = tiếp tục sửa", async () => {
    const { onKeep, onDiscard } = setup()
    expect(
      screen.getByRole("button", { name: t.common.discard.keep })
    ).toHaveFocus()
    await userEvent.keyboard("{Escape}")
    expect(onKeep).toHaveBeenCalledTimes(1)
    expect(onDiscard).not.toHaveBeenCalled()
  })

  it("bấm Bỏ thay đổi → onDiscard; mô tả truyền vào thay câu mặc định", async () => {
    const { onDiscard } = setup("Ảnh chưa tải xong sẽ bị dừng.")
    expect(
      screen.getByText("Ảnh chưa tải xong sẽ bị dừng.")
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole("button", { name: t.common.discard.confirm })
    )
    expect(onDiscard).toHaveBeenCalledTimes(1)
  })
})
