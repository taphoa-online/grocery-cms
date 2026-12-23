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
import { formatNumber } from "@/lib/money"
import { t } from "@/locales"

import { handleProductError } from "../api/handle-product-error"
import { useDeleteProduct } from "../api/use-product-mutations"
import type { ProductListItem } from "../lib/types"

/** Xác nhận xoá (DESIGN.md 2.12). "Huỷ" nhận focus mặc định; lỗi kết nối thì hộp còn mở, toast có "Thử lại". */
export function DeleteProductDialog({
  product,
  onClose,
  onGone,
}: {
  product: ProductListItem
  onClose: () => void
  onGone: (traceId: string | null) => void
}) {
  const texts = t.products.remove
  const queryClient = useQueryClient()
  const remove = useDeleteProduct()
  const removed = useRef(false)
  const { quantity } = product.stock

  const confirm = () => {
    if (remove.isPending) return
    // mutateAsync: danh sách tải lại xong mới đóng hộp, để dòng vừa xoá không còn hiện phía sau.
    remove.mutateAsync(product.id).then(
      () => {
        removed.current = true
        notify.success(texts.deleted)
        onClose()
      },
      (error: unknown) => {
        const decision = handleProductError(queryClient, error, "delete", {
          retry: confirm,
        })
        if (decision.kind === "gone") {
          removed.current = true
          onGone(decision.traceId)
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
          // Nút ⋯ của dòng vừa xoá không còn để trả focus về.
          if (!removed.current) return
          event.preventDefault()
          document.getElementById(MAIN_CONTENT_ID)?.focus()
        }}
      >
        <AlertDialogTitle className="break-words">
          {texts.confirmTitle(product.name)}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {texts.permanent(product.images.length)}
          {quantity > 0 && (
            <>
              {" "}
              {texts.stockLeft(
                t.products.quantityWithUnit(
                  formatNumber(quantity),
                  product.unit
                )
              )}
            </>
          )}
          {product.visible && (
            <span className="mt-2 block">{texts.hideInstead}</span>
          )}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>
            {t.common.cancel}
          </AlertDialogCancel>
          <Button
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
            {remove.isPending ? texts.deleting : texts.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
