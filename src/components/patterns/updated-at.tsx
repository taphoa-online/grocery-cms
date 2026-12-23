import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { formatUpdatedAt } from "@/lib/datetime"

/** Thời điểm cập nhật: chữ ngắn trong bảng, đầy đủ ở tooltip và cho trình đọc màn hình (DESIGN.md 2.4). */
export function UpdatedAt({ iso, now }: { iso: string; now: Date }) {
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
