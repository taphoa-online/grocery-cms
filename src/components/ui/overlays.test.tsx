import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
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
  SheetTrigger,
} from "@/components/ui/sheet"
import { Toaster } from "@/components/ui/sonner"
import { t } from "@/locales"
import { toast } from "sonner"

describe("Sheet", () => {
  it("mở thành dialog có tiêu đề, nút đóng có nhãn tiếng Việt và trả focus về nút mở", async () => {
    const user = userEvent.setup()
    render(
      <Sheet>
        <SheetTrigger asChild>
          <Button>Mở</Button>
        </SheetTrigger>
        <SheetContent>
          <SheetTitle>Sửa danh mục</SheetTitle>
          <SheetDescription>Mô tả</SheetDescription>
        </SheetContent>
      </Sheet>
    )

    await user.click(screen.getByRole("button", { name: "Mở" }))
    const dialog = screen.getByRole("dialog", { name: "Sửa danh mục" })
    expect(dialog.className).toContain("shadow-overlay")

    await user.click(
      within(dialog).getByRole("button", { name: t.common.close })
    )
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Mở" })).toHaveFocus()
  })
})

describe("Sheet và toast", () => {
  it("bấm nút trên toast không đóng sheet", async () => {
    const user = userEvent.setup()
    render(
      <>
        <Sheet defaultOpen>
          <SheetContent>
            <SheetTitle>Sửa danh mục</SheetTitle>
            <SheetDescription>Mô tả</SheetDescription>
          </SheetContent>
        </Sheet>
        <Toaster />
      </>
    )
    let clicked = false
    toast.error("Lỗi", {
      action: { label: "Thử lại", onClick: () => (clicked = true) },
    })

    await user.click(await screen.findByRole("button", { name: "Thử lại" }))
    expect(clicked).toBe(true)
    expect(
      screen.getByRole("dialog", { name: "Sửa danh mục" })
    ).toBeInTheDocument()
  })
})

describe("AlertDialog", () => {
  it("là alertdialog và nút Huỷ nhận focus mặc định", async () => {
    const user = userEvent.setup()
    render(
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button>Xoá</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>Xoá danh mục Bia?</AlertDialogTitle>
          <AlertDialogDescription>Không khôi phục được.</AlertDialogDescription>
          <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    )

    await user.click(screen.getByRole("button", { name: "Xoá" }))
    expect(
      screen.getByRole("alertdialog", { name: "Xoá danh mục Bia?" })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: t.common.cancel })).toHaveFocus()
  })
})

describe("DropdownMenuItem", () => {
  it("mục bị khoá vẫn hiện và đọc được lý do qua aria-describedby", async () => {
    const user = userEvent.setup()
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>Thao tác</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Sửa</DropdownMenuItem>
          <DropdownMenuItem disabled reason="Còn danh mục con" tone="danger">
            Xoá
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )

    await user.click(screen.getByRole("button", { name: "Thao tác" }))
    const item = screen.getByRole("menuitem", { name: "Xoá" })
    expect(item).toHaveAttribute("aria-disabled", "true")
    expect(item).toHaveAccessibleDescription("Còn danh mục con")
    expect(item).toHaveAttribute("data-tone", "danger")
  })

  it("mục đang bật không hiện lý do", async () => {
    const user = userEvent.setup()
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>Thao tác</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem reason="Không dùng">Sửa</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )

    await user.click(screen.getByRole("button", { name: "Thao tác" }))
    expect(screen.getByRole("menuitem", { name: "Sửa" })).not.toHaveAttribute(
      "aria-describedby"
    )
    expect(screen.queryByText("Không dùng")).not.toBeInTheDocument()
  })
})
