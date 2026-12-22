import { useState } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { t } from "@/locales"

/**
 * Dòng "Mã tra cứu" kèm nút sao chép (DESIGN.md 2.7). Không có mã thì không hiện gì.
 * Trình duyệt không cho ghi clipboard (http thường, bị chặn quyền) thì mã vẫn đọc và chọn được bằng tay.
 */
export function TraceId({ id }: { id: string | null }) {
  const [copied, setCopied] = useState(false)
  if (!id) return null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <p className="mt-1 flex items-center gap-1 text-caption text-ink-2">
      <span className="select-all">{t.common.traceId(id)}</span>
      <Button
        variant="ghost"
        size="icon"
        className="hit-area-24 size-6 pointer-coarse:size-6"
        onClick={copy}
        aria-label={copied ? t.common.copied : t.common.copyTraceId}
      >
        {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
      </Button>
    </p>
  )
}
