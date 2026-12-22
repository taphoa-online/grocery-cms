import { ChevronRightIcon, GripVerticalIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { TableCell, TableRow } from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { formatUpdatedAt } from "@/lib/datetime"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

import { CHILD_WARNING_AT, MAX_CHILDREN } from "../lib/limits"
import type {
  CategoryRow as Row,
  DisplayVisibility,
  RowActions,
} from "../lib/types"
import { RowActionsMenu, type RowActionHandlers } from "./row-actions-menu"

const BADGE_TONE: Record<DisplayVisibility, "success" | "neutral" | "warning"> =
  {
    visible: "success",
    hidden: "neutral",
    "hidden-by-parent": "warning",
  }

/** Gân lá (DESIGN.md 2.5): đường 2px brand-300 nối dòng con vào gốc, bo góc ở nhánh cuối. */
function LeafVein({ isLast }: { isLast: boolean }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-y-0 left-6">
      {isLast ? (
        <span className="absolute top-0 left-0 h-1/2 w-3 rounded-bl-md border-b-2 border-l-2 border-brand-300" />
      ) : (
        <>
          <span className="absolute inset-y-0 left-0 border-l-2 border-brand-300" />
          <span className="absolute top-1/2 left-0 w-3 border-t-2 border-brand-300" />
        </>
      )}
    </span>
  )
}

function VisibilityBadge({ row }: { row: Row }) {
  const label = t.categories.visibility[row.visibility]
  const tone = BADGE_TONE[row.visibility]
  if (row.visibility !== "hidden-by-parent" || !row.parent) {
    return <Badge tone={tone}>{label}</Badge>
  }
  const hint = t.categories.hiddenByParentHint(row.parent.name)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* Focus được để người dùng bàn phím cũng đọc được lý do. */}
        <Badge tone={tone} tabIndex={0}>
          {label}
          <span className="sr-only">. {hint}</span>
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  )
}

function UpdatedAt({ iso, now }: { iso: string; now: Date }) {
  const text = formatUpdatedAt(iso, now)
  if (!text) return null
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <time
          dateTime={iso}
          tabIndex={0}
          aria-label={text.full}
          className="rounded-sm text-ink-2 tabular-nums"
        >
          {text.short}
        </time>
      </TooltipTrigger>
      <TooltipContent>{text.full}</TooltipContent>
    </Tooltip>
  )
}

/** Bấm tên cũng mở khung sửa (DESIGN.md 2.4). */
function NameButton({
  name,
  strong = false,
  onClick,
}: {
  name: string
  strong?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        // Đệm dọc bù bằng lề âm: vùng bấm cao 32px mà dòng không cao thêm (DESIGN.md 2.10).
        "-my-1.5 rounded-sm py-1.5 text-left text-ink underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring",
        strong ? "text-body-strong" : "text-body"
      )}
    >
      {name}
    </button>
  )
}

/** Cột tay nắm chỉ có ở màn hình ≥ 768px với chuột/bút (research R8); nơi khác sắp xếp bằng menu dòng. */
export const HANDLE_COLUMN = "hidden w-8 pr-0 md:pointer-fine:table-cell"

/** Tay nắm ⠿ (DESIGN.md 2.5): chỉ tay nắm bắt đầu kéo; Space nhấc, ↑/↓ di chuyển, Space thả, Esc huỷ. */
function DragHandle({
  name,
  handleRef,
  disabled,
}: {
  name: string
  handleRef: (element: Element | null) => void
  disabled: boolean
}) {
  return (
    <button
      ref={handleRef}
      type="button"
      disabled={disabled}
      aria-label={t.categories.reorder.handle(name)}
      className="hit-area-24 inline-flex size-6 cursor-grab touch-none items-center justify-center rounded-sm text-ink-2 outline-none hover:bg-brand-100 focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
    >
      <GripVerticalIcon aria-hidden className="size-4" />
    </button>
  )
}

/** Một dòng của cây danh mục (DESIGN.md 2.4, 2.5). */
export function CategoryRow({
  row,
  now,
  actions,
  handlers,
  flash,
  active,
  onFlashEnd,
  onToggleExpanded,
  rowRef,
  handleRef,
  dragDisabled,
  dragging,
}: {
  row: Row
  now: Date
  actions: RowActions
  handlers: RowActionHandlers
  /** Nháy nền brand-100 một lần (600ms) sau khi thêm/sửa — tắt khi giảm chuyển động. */
  flash: boolean
  /** Dòng đang mở trong khung sửa: nền brand-100 (DESIGN.md 2.4). */
  active: boolean
  onFlashEnd: () => void
  onToggleExpanded: (id: number) => void
  /** Dòng con: chính dòng là phần tử kéo. Dòng gốc: phần tử kéo là cả nhóm (tbody), không truyền. */
  rowRef?: (element: Element | null) => void
  handleRef: (element: Element | null) => void
  /** Cấp chỉ có 1 danh mục: không kéo được. */
  dragDisabled: boolean
  dragging: boolean
}) {
  const { category } = row
  const isRoot = row.depth === 0
  const nearFull = row.childCount >= CHILD_WARNING_AT

  return (
    <TableRow
      ref={rowRef}
      data-depth={row.depth}
      data-flash={flash || undefined}
      data-dragging={dragging || undefined}
      aria-current={active || undefined}
      onAnimationEnd={flash ? onFlashEnd : undefined}
      className={cn(
        isRoot && "bg-brand-50 hover:bg-brand-100",
        active && "bg-brand-100",
        dragging && "opacity-60",
        flash && "animate-[row-flash_600ms_ease-out] motion-reduce:animate-none"
      )}
    >
      <TableCell className={HANDLE_COLUMN}>
        <DragHandle
          name={category.name}
          handleRef={handleRef}
          disabled={dragDisabled}
        />
      </TableCell>
      <TableCell className="relative">
        {isRoot ? (
          <div className="flex items-center gap-2">
            {row.childCount > 0 ? (
              <button
                type="button"
                aria-expanded={row.expanded}
                aria-label={t.categories.toggleChildren(category.name)}
                onClick={() => onToggleExpanded(category.id)}
                className="hit-area-24 inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-ink-2 outline-none hover:bg-brand-100 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronRightIcon
                  aria-hidden
                  className={cn(
                    "size-4 transition-transform motion-reduce:transition-none",
                    row.expanded && "rotate-90"
                  )}
                />
              </button>
            ) : (
              <span aria-hidden className="size-6 shrink-0" />
            )}
            <NameButton
              name={category.name}
              strong
              onClick={() => handlers.onEdit(category)}
            />
            <span
              aria-label={t.categories.childCountLabel(
                row.childCount,
                MAX_CHILDREN
              )}
              className={cn(
                "text-caption tabular-nums",
                nearFull ? "text-warning-fg" : "text-ink-2"
              )}
            >
              {t.categories.childCount(row.childCount, MAX_CHILDREN)}
            </span>
          </div>
        ) : (
          <>
            <LeafVein isLast={row.isLast} />
            <span className="block pl-7">
              <NameButton
                name={category.name}
                onClick={() => handlers.onEdit(category)}
              />
            </span>
          </>
        )}
      </TableCell>
      <TableCell className="hidden text-ink-2 md:table-cell">
        {t.categories.slugPath(category.slug)}
      </TableCell>
      <TableCell>
        <VisibilityBadge row={row} />
      </TableCell>
      <TableCell className="hidden text-right md:table-cell">
        <UpdatedAt iso={category.updatedAt} now={now} />
      </TableCell>
      <TableCell className="w-12 text-right">
        <RowActionsMenu
          category={category}
          actions={actions}
          handlers={handlers}
        />
      </TableCell>
    </TableRow>
  )
}
