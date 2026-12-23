import { useState } from "react"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"

import { returnFocusTarget } from "./use-return-focus"

type Kind = "sheet" | "alert"

/** Hộp mở bằng state, không có Trigger — cách các trang đang dùng. */
function Demo({ focusElsewhere = false }: { focusElsewhere?: boolean }) {
  const [open, setOpen] = useState<Kind | null>(null)
  const close = () => setOpen(null)
  const onCloseAutoFocus = (event: Event) => {
    if (!focusElsewhere) return
    event.preventDefault()
    document.getElementById("elsewhere")?.focus()
  }
  return (
    <>
      <button onClick={() => setOpen("sheet")}>Mở khung</button>
      <button id="elsewhere">Nơi khác</button>
      <DropdownMenu>
        <DropdownMenuTrigger>Thao tác</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => setOpen("alert")}>
            Xoá
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {open === "sheet" && (
        <Sheet open onOpenChange={close}>
          <SheetContent onCloseAutoFocus={onCloseAutoFocus}>
            <SheetTitle>Sửa</SheetTitle>
            <SheetDescription>Mô tả</SheetDescription>
          </SheetContent>
        </Sheet>
      )}
      {open === "alert" && (
        <AlertDialog open onOpenChange={close}>
          <AlertDialogContent>
            <AlertDialogTitle>Xoá?</AlertDialogTitle>
            <AlertDialogDescription>Mô tả</AlertDialogDescription>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}

describe("trả focus khi đóng hộp", () => {
  it("hộp mở bằng nút → về nút đó", async () => {
    const user = userEvent.setup()
    render(<Demo />)
    await user.click(screen.getByRole("button", { name: "Mở khung" }))
    await user.keyboard("{Escape}")
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Mở khung" })).toHaveFocus()
    )
  })

  it("hộp mở từ mục menu → về nút mở menu", async () => {
    const user = userEvent.setup()
    render(<Demo />)
    await user.click(screen.getByRole("button", { name: "Thao tác" }))
    await user.click(screen.getByRole("menuitem", { name: "Xoá" }))
    expect(await screen.findByRole("button", { name: "Huỷ" })).toHaveFocus()
    await user.keyboard("{Escape}")
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Thao tác" })).toHaveFocus()
    )
  })

  it("nơi gọi tự đặt focus → giữ theo nơi gọi", async () => {
    const user = userEvent.setup()
    render(<Demo focusElsewhere />)
    await user.click(screen.getByRole("button", { name: "Mở khung" }))
    await user.keyboard("{Escape}")
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Nơi khác" })).toHaveFocus()
    )
  })
})

describe("returnFocusTarget", () => {
  it("null → null; menu không rõ nút mở → null", () => {
    expect(returnFocusTarget(null)).toBeNull()
    document.body.innerHTML =
      '<div role="menu" aria-labelledby="mat"><i tabindex="0"></i></div>'
    expect(returnFocusTarget(document.querySelector("i"))).toBeNull()
    document.body.innerHTML = ""
  })
})
