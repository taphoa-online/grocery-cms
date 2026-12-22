import { MoreHorizontalIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { t } from "@/locales"

import type { ActionState, AdminCategory, RowActions } from "../lib/types"

export type RowActionHandlers = {
  onEdit: (category: AdminCategory) => void
  onAddChild: (category: AdminCategory) => void
  onToggleVisibility: (category: AdminCategory, next: boolean) => void
  /** "Chuyển lên"/"Chuyển xuống": cùng đường lưu với kéo thả. */
  onMove: (category: AdminCategory, direction: "up" | "down") => void
  /** Mở hộp xác nhận xoá. */
  onRemove: (category: AdminCategory) => void
}

const reasonOf = (state: ActionState) =>
  state.enabled ? undefined : t.categories.disabledReasons[state.reason]

/**
 * Menu `⋯` của dòng (DESIGN.md 2.4). Mục bị khoá vẫn hiện, lý do nằm dưới nhãn — đọc được trên cảm ứng và
 * bởi trình đọc màn hình.
 */
export function RowActionsMenu({
  category,
  actions,
  handlers,
}: {
  category: AdminCategory
  actions: RowActions
  handlers: RowActionHandlers
}) {
  const { edit, addChild, moveUp, moveDown, toggleVisibility, remove } = actions
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t.categories.menu.trigger(category.name)}
        >
          <MoreHorizontalIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuGroup>
          <DropdownMenuItem
            disabled={!edit.enabled}
            reason={reasonOf(edit)}
            onSelect={() => handlers.onEdit(category)}
          >
            {t.categories.menu.edit}
          </DropdownMenuItem>
          {addChild && (
            <DropdownMenuItem
              disabled={!addChild.enabled}
              reason={reasonOf(addChild)}
              onSelect={() => handlers.onAddChild(category)}
            >
              {t.categories.menu.addChild}
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            disabled={!moveUp.enabled}
            reason={reasonOf(moveUp)}
            onSelect={() => handlers.onMove(category, "up")}
          >
            {t.categories.menu.moveUp}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={!moveDown.enabled}
            reason={reasonOf(moveDown)}
            onSelect={() => handlers.onMove(category, "down")}
          >
            {t.categories.menu.moveDown}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            disabled={!toggleVisibility.enabled}
            reason={reasonOf(toggleVisibility)}
            onSelect={() =>
              handlers.onToggleVisibility(category, toggleVisibility.next)
            }
          >
            {toggleVisibility.next
              ? t.categories.menu.show
              : t.categories.menu.hide}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            tone="danger"
            disabled={!remove.enabled}
            reason={reasonOf(remove)}
            onSelect={() => handlers.onRemove(category)}
          >
            {t.categories.menu.remove}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
