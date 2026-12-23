import { useState } from "react"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"

function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Mở</button>
      <div data-sonner-toaster>
        <button style={{ pointerEvents: "auto" }}>Thử lại</button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Chỉnh tồn kho</DialogTitle>
          <DialogDescription>Coca</DialogDescription>
          <input aria-label="Số tồn" />
          <button>Lưu</button>
        </DialogContent>
      </Dialog>
    </>
  )
}

describe("Dialog", () => {
  it("mở: focus vào ô đầu, Tab quay vòng trong hộp; Esc đóng và trả focus", async () => {
    const user = userEvent.setup()
    render(<Demo />)
    const trigger = screen.getByRole("button", { name: "Mở" })
    await user.click(trigger)

    expect(
      screen.getByRole("dialog", { name: "Chỉnh tồn kho" })
    ).toHaveAccessibleDescription("Coca")
    expect(screen.getByRole("textbox")).toHaveFocus()
    await user.tab()
    await user.tab()
    expect(screen.getByRole("textbox")).toHaveFocus()

    await user.keyboard("{Escape}")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it("bấm nút trên toast không đóng hộp", async () => {
    const user = userEvent.setup()
    render(<Demo />)
    await user.click(screen.getByRole("button", { name: "Mở" }))
    await user.click(
      screen.getByRole("button", { name: "Thử lại", hidden: true })
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})
