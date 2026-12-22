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

/**
 * Hỏi trước khi ẩn danh mục gốc còn con đang hiện (DESIGN.md 2.6). "Huỷ" nhận focus mặc định.
 */
export function HideCategoryDialog({
  name,
  visibleChildCount,
  onCancel,
  onConfirm,
}: {
  name: string
  visibleChildCount: number
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent>
        <AlertDialogTitle>
          {t.categories.visibilityChange.confirmTitle(name)}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {t.categories.visibilityChange.confirmDescription(visibleChildCount)}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            {t.categories.visibilityChange.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
