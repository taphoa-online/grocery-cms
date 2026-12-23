import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { t } from "@/locales"

/** Hỏi trước khi bỏ dữ liệu chưa lưu (DESIGN.md 2.6). "Tiếp tục sửa" nhận focus mặc định; Esc = tiếp tục sửa. */
export function DiscardDialog({
  open,
  description = t.common.discard.description,
  onKeep,
  onDiscard,
}: {
  open: boolean
  description?: string
  onKeep: () => void
  onDiscard: () => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onKeep()}>
      <AlertDialogContent>
        <AlertDialogTitle>{t.common.discard.title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>{t.common.discard.keep}</AlertDialogCancel>
          <AlertDialogAction onClick={onDiscard}>
            {t.common.discard.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
