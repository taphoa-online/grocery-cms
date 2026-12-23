import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"

import { TraceId } from "@/components/patterns/trace-id"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { t } from "@/locales"

import type { UploadItem } from "../lib/types"
import { uploadStatusText } from "../lib/upload-text"

/** Danh sách tệp của lượt tải: tệp nào đã lưu, tệp nào chưa và vì sao (FR-030). */
export function UploadList({
  items,
  locked,
  onRetry,
  onRecheck,
  onDismiss,
}: {
  items: readonly UploadItem[]
  /** Đang sắp xếp, gỡ hoặc kiểm tra ảnh: chưa thử lại được. */
  locked: boolean
  onRetry: (key: string) => void
  onRecheck: (key: string) => void
  onDismiss: (key: string) => void
}) {
  const texts = t.products.images
  if (items.length === 0) return null
  return (
    <ul aria-label={texts.uploadList} className="mt-4 flex flex-col">
      {items.map((item) => {
        const isRunning =
          item.status === "queued" || item.status === "uploading"
        const isSaved = item.status === "saved"
        return (
          <li
            key={item.key}
            aria-label={item.fileName}
            className="border-t border-hairline py-2"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {!isRunning &&
                (isSaved ? (
                  <CircleCheckIcon
                    aria-hidden
                    className="size-4 shrink-0 text-success-fg"
                  />
                ) : (
                  <CircleAlertIcon
                    aria-hidden
                    className="size-4 shrink-0 text-danger-fg"
                  />
                ))}
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate text-body text-ink">{item.fileName}</p>
                <p
                  className={cn(
                    "text-caption",
                    isRunning || isSaved ? "text-ink-2" : "text-danger-fg"
                  )}
                >
                  {uploadStatusText(item)}
                </p>
                <TraceId id={item.traceId} />
              </div>
              {!isRunning && !isSaved && (
                <div className="flex gap-1">
                  {item.status === "uncertain" ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="pointer-coarse:h-11"
                      disabled={locked}
                      aria-label={texts.actionFor(texts.recheck, item.fileName)}
                      onClick={() => onRecheck(item.key)}
                    >
                      {texts.recheck}
                    </Button>
                  ) : (
                    item.canRetry && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="pointer-coarse:h-11"
                        disabled={locked}
                        aria-label={texts.actionFor(
                          t.common.retry,
                          item.fileName
                        )}
                        onClick={() => onRetry(item.key)}
                      >
                        {t.common.retry}
                      </Button>
                    )
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="pointer-coarse:h-11"
                    aria-label={texts.actionFor(texts.dismiss, item.fileName)}
                    onClick={() => onDismiss(item.key)}
                  >
                    {texts.dismiss}
                  </Button>
                </div>
              )}
            </div>
            {item.status === "uploading" && (
              <div
                role="progressbar"
                aria-label={item.fileName}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={
                  item.progress === null
                    ? undefined
                    : Math.round(item.progress * 100)
                }
                className="mt-2 h-0.5 overflow-hidden rounded-pill bg-brand-100"
              >
                <div
                  className="h-full bg-brand-600 transition-[width] motion-reduce:transition-none"
                  style={{ width: `${(item.progress ?? 0) * 100}%` }}
                />
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
