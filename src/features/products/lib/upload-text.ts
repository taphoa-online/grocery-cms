import { t } from "@/locales"

import type { UploadItem } from "./types"

/** Trạng thái của một tệp thành chữ: hiện trong danh sách và đọc cho trình đọc màn hình. */
export function uploadStatusText(
  item: Pick<UploadItem, "status" | "reason" | "progress">
): string {
  const texts = t.products.images
  switch (item.status) {
    case "queued":
      return texts.status.queued
    case "uploading":
      return item.progress === null
        ? texts.status.uploading
        : texts.status.uploadingPercent(Math.round(item.progress * 100))
    case "saved":
      return texts.status.saved
    case "uncertain":
      return texts.status.uncertain
    default:
      return texts.reasons[item.reason ?? "server"]
  }
}
