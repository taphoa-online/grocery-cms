/** Câu lỗi dưới ô (DESIGN.md 2.7), gắn vào ô bằng `aria-describedby`. */
export function FieldMessage({ id, text }: { id: string; text?: string }) {
  if (!text) return null
  return (
    <p id={id} className="text-caption text-danger-fg">
      {text}
    </p>
  )
}

/** Ghép các id mô tả, bỏ phần rỗng. */
export const describedBy = (...ids: Array<string | false | undefined>) =>
  ids.filter(Boolean).join(" ") || undefined
