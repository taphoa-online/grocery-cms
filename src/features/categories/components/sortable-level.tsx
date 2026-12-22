/*
 * NƠI DUY NHẤT import @dnd-kit/* (research R1): thư viện còn ở bản 0.x, gói lại một chỗ để đổi bản / đổi thư
 * viện chỉ sửa file này. Thứ tự mới do hàm pure moveWithinLevel tính, không dùng helper `move` của thư viện.
 */
import type { ReactNode } from "react"
import {
  Accessibility,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/dom"
import { DragDropProvider } from "@dnd-kit/react"
import { isSortable, useSortable } from "@dnd-kit/react/sortable"

import { t } from "@/locales"

import { parseSortGroupId, sortGroupId } from "../lib/sort-groups"

type RowData = { name: string }

const nameOf = (source: unknown) =>
  (source as { data?: Partial<RowData> } | null)?.data?.name ?? ""

/**
 * Vùng kéo thả của cả bảng. Chỉ báo `(levelParentId, from, to)` khi thả trong cùng cấp và vị trí đổi; Esc
 * huỷ thì không báo gì. Câu cho trình đọc màn hình lấy từ `t` (không dùng câu tiếng Anh mặc định); câu
 * "đã chuyển…" sau khi thả do trang đọc qua aria-live để không đọc trùng.
 */
export function ReorderProvider({
  children,
  onReorder,
}: {
  children: ReactNode
  onReorder: (levelParentId: number | null, from: number, to: number) => void
}) {
  const texts = t.categories.reorder
  return (
    <DragDropProvider
      plugins={(defaults) => [
        ...defaults,
        Accessibility.configure({
          screenReaderInstructions: { draggable: texts.instructions },
          announcements: {
            dragstart: ({ operation: { source } }: DragStartEvent) =>
              source ? texts.picked(nameOf(source)) : undefined,
            dragover: ({ operation: { source } }: DragOverEvent) =>
              isSortable(source)
                ? texts.over(nameOf(source), source.index + 1)
                : undefined,
            dragend: ({ operation: { source }, canceled }: DragEndEvent) =>
              source && canceled ? texts.canceled(nameOf(source)) : undefined,
          },
        }),
      ]}
      onDragOver={(event) => {
        // Không cho sắp xếp lạc quan sang cấp khác (type/accept đã chặn thả; đây chặn cả hiệu ứng).
        const { source, target } = event.operation
        if (
          isSortable(source) &&
          isSortable(target) &&
          source.group !== target.group
        )
          event.preventDefault()
      }}
      onDragEnd={(event) => {
        if (event.canceled) return
        const { source } = event.operation
        if (!isSortable(source) || source.initialGroup !== source.group) return
        const level = parseSortGroupId(source.group)
        if (level === undefined || source.initialIndex === source.index) return
        onReorder(level, source.initialIndex, source.index)
      }}
    >
      {children}
    </DragDropProvider>
  )
}

/**
 * Một phần tử kéo được trong một cấp. `ref` gắn vào phần tử di chuyển (tbody của gốc, tr của con),
 * `handleRef` gắn vào tay nắm — chỉ tay nắm mới bắt đầu kéo.
 */
export function useSortableRow({
  id,
  index,
  levelParentId,
  name,
  disabled,
}: {
  id: number
  index: number
  levelParentId: number | null
  name: string
  disabled: boolean
}): {
  ref: (element: Element | null) => void
  handleRef: (element: Element | null) => void
  isDragging: boolean
} {
  const group = sortGroupId(levelParentId)
  const { ref, handleRef, isDragging } = useSortable<RowData>({
    id,
    index,
    group,
    type: group,
    accept: group,
    data: { name },
    disabled,
  })
  return { ref, handleRef, isDragging }
}
