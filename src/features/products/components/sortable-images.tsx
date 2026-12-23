/*
 * Một trong hai nơi được import @dnd-kit/* (cùng categories/components/sortable-level.tsx, xem eslint.config.js):
 * thư viện còn ở bản 0.x, gói lại để nâng bản chỉ sửa ở đây. Thứ tự mới do hàm pure planImageOrder tính.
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

type ImageData = { name: string }

const nameOf = (source: unknown) =>
  (source as { data?: Partial<ImageData> } | null)?.data?.name ?? ""

/** Vùng kéo thả của lưới ảnh. Chỉ báo `(from, to)` khi thả ở vị trí khác; Esc thì không báo gì. */
export function ImageReorderProvider({
  children,
  onReorder,
}: {
  children: ReactNode
  onReorder: (from: number, to: number) => void
}) {
  const texts = t.products.images.reorder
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
            // Câu "đã chuyển…" do khu ảnh đọc sau khi thả, để không đọc trùng.
            dragend: ({ operation: { source }, canceled }: DragEndEvent) =>
              source && canceled ? texts.canceled(nameOf(source)) : undefined,
          },
        }),
      ]}
      onDragEnd={(event) => {
        const { source } = event.operation
        if (event.canceled || !isSortable(source)) return
        if (source.initialIndex !== source.index)
          onReorder(source.initialIndex, source.index)
      }}
    >
      {children}
    </DragDropProvider>
  )
}

/** Một ô ảnh kéo được; chỉ tay nắm (`handleRef`) bắt đầu kéo. */
export function useSortableImage({
  id,
  index,
  name,
  disabled,
}: {
  id: number
  index: number
  name: string
  disabled: boolean
}) {
  const { ref, handleRef, isDragging } = useSortable<ImageData>({
    id,
    index,
    data: { name },
    disabled,
  })
  return { ref, handleRef, isDragging }
}
