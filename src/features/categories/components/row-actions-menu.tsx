import { MoreHorizontalIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { t } from "@/locales"

import type { ActionState, AdminCategory, RowActions } from "../lib/types"

export type RowActionHandlers = {
  onEdit: (category: AdminCategory) => void
  onAddChild: (category: AdminCategory) => void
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
  const { edit, addChild } = actions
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
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
