import { useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Loader2Icon } from "lucide-react"

import { MAIN_CONTENT_ID } from "@/components/layout/app-shell"
import { InlineBanner } from "@/components/patterns/inline-banner"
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
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { t } from "@/locales"

import { categoryKeys } from "../api/category-keys"
import { useRemoveCategory } from "../api/use-category-mutations"
import { mapCategoryError } from "../lib/category-errors"
import type { AdminCategory, CategoryErrorKey } from "../lib/types"

type Banner = { messageKey: CategoryErrorKey; traceId: string | null }

/**
 * Xác nhận xoá (DESIGN.md 2.8, contracts/ui-states.md mục 1 cột delete). "Huỷ" nhận focus mặc định. Nút xoá là
 * `Button` thường (không phải AlertDialogAction) để hộp còn mở khi bị từ chối: còn danh mục con → banner và
 * khoá nút; đã bị xoá ở nơi khác → đóng hộp, toast, tải lại cây; lỗi kết nối/máy chủ → toast có "Thử lại".
 */
export function DeleteCategoryDialog({
  category,
  onClose,
}: {
  category: AdminCategory
  /** Huỷ, xoá xong, hoặc danh mục đã không còn. */
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const remove = useRemoveCategory()
  const [banner, setBanner] = useState<Banner | null>(null)
  const deleted = useRef(false)
  const locked = banner?.messageKey === "inUse"
  const texts = t.categories.remove

  const confirm = () => {
    if (remove.isPending || locked) return
    remove.mutateAsync(category.id).then(
      () => {
        deleted.current = true
        notify.success(texts.deleted)
        onClose()
      },
      (error: unknown) => {
        const { decision, refetchTree } = mapCategoryError(
          toApiErrorLike(error),
          "delete"
        )
        if (refetchTree)
          void queryClient.invalidateQueries({ queryKey: categoryKeys.all })
        if (decision.kind === "banner") {
          setBanner({
            messageKey: decision.messageKey,
            traceId: decision.traceId,
          })
        } else if (decision.kind === "gone") {
          onClose()
          notify.danger(t.categories.errors.notFound, {
            traceId: decision.traceId,
          })
        } else if (decision.kind === "toast") {
          notify.danger(t.categories.errors[decision.messageKey], {
            traceId: decision.traceId,
            action: decision.retry
              ? { label: t.common.retry, onClick: confirm }
              : undefined,
          })
        }
      }
    )
  }

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        // Đang gửi thì không đóng (Esc / Huỷ): kết quả còn phải báo trong hộp.
        if (!open && !remove.isPending) onClose()
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          // Nút ⋯ của dòng vừa xoá không còn để trả focus về: đưa về vùng nội dung thay vì rơi ra body.
          if (!deleted.current) return
          event.preventDefault()
          document.getElementById(MAIN_CONTENT_ID)?.focus()
        }}
      >
        <AlertDialogTitle>{texts.confirmTitle(category.name)}</AlertDialogTitle>
        <AlertDialogDescription>
          {texts.confirmDescription}
        </AlertDialogDescription>
        {banner && (
          <InlineBanner
            tone="danger"
            title={t.categories.errors[banner.messageKey]}
            traceId={banner.traceId}
          />
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>
            {t.common.cancel}
          </AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={remove.isPending || locked}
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
