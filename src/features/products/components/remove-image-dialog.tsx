import { useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Loader2Icon } from "lucide-react"

import { MAIN_CONTENT_ID } from "@/components/layout/app-shell"
import { notify } from "@/components/patterns/notify"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { t } from "@/locales"

import { handleProductError } from "../api/handle-product-error"
import { useRemoveImage } from "../api/use-image-mutations"

/** Hỏi trước khi gỡ ảnh: máy chủ xoá hẳn tệp (DESIGN.md quyết định 30). */
export function RemoveImageDialog({
  productId,
  imageId,
  onClose,
  onGone,
}: {
  productId: number
  imageId: number
  onClose: () => void
  onGone: () => void
}) {
  const texts = t.products.images.remove
  const queryClient = useQueryClient()
  const remove = useRemoveImage(productId)
  const removed = useRef(false)

  const confirm = () => {
    if (remove.isPending) return
    remove.mutateAsync(imageId).then(
      () => {
        removed.current = true
        notify.success(texts.done)
        onClose()
      },
      (error: unknown) => {
        const decision = handleProductError(
          queryClient,
          error,
          "image-delete",
          { productId, retry: confirm }
        )
        if (decision.kind === "gone") onGone()
        // Không có gì để thử lại (ảnh đã được gỡ từ trước) → đóng; còn lại giữ hộp cho "Thử lại".
        else if (decision.kind === "toast" && !decision.retry) {
          removed.current = true
          onClose()
        }
      }
    )
  }

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !remove.isPending) onClose()
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          // Nút ⋯ của ảnh vừa gỡ không còn; giữ chỗ cuộn để vẫn thấy khu ảnh.
          if (!removed.current) return
          event.preventDefault()
          document
            .getElementById(MAIN_CONTENT_ID)
            ?.focus({ preventScroll: true })
        }}
      >
        <AlertDialogTitle>{texts.title}</AlertDialogTitle>
        <AlertDialogDescription>{texts.description}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>
            {t.common.cancel}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={remove.isPending}
            onClick={confirm}
          >
            {remove.isPending && (
              <Loader2Icon
                aria-hidden
                className="animate-spin motion-reduce:animate-none"
              />
            )}
            {remove.isPending ? texts.removing : texts.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
