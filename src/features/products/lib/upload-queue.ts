import { CLIENT_ERROR_CODES } from "@/lib/api/api-error"
import type { ApiErrorLike } from "@/lib/api/to-api-error"

import { PRODUCT_ERROR_CODES } from "./product-errors"
import type { ProductImage, UploadItem, UploadReason } from "./types"

/*
 * Hàng đợi tải ảnh (data-model.md mục 6): mỗi lúc một tệp, theo đúng thứ tự đã chọn. Ở đây chỉ có quyết định;
 * gọi API nằm ở api/use-image-upload.ts.
 */

/** Lỗi khi tải một tệp → cách xử lý (contracts/ui-states.md mục 4). */
export type UploadFailure =
  /** Hết phiên: app đang chuyển sang trang đăng nhập. */
  | { kind: "ignored" }
  /** Sản phẩm đã bị xoá. */
  | { kind: "gone" }
  /** Không biết máy chủ đã lưu ảnh chưa: phải đọc lại danh sách ảnh. */
  | { kind: "uncertain"; reason: UploadReason }
  | {
      kind: "failed"
      reason: UploadReason
      /** Lỗi chung: dừng cả các tệp sau. */
      stop: boolean
      canRetry: boolean
      /** Ảnh trên máy chủ đã khác với màn hình. */
      refetch: boolean
    }

export function uploadFailure(error: ApiErrorLike): UploadFailure {
  const failed = (
    reason: UploadReason,
    { stop = false, canRetry = false, refetch = false } = {}
  ): UploadFailure => ({ kind: "failed", reason, stop, canRetry, refetch })

  switch (error.code) {
    case CLIENT_ERROR_CODES.sessionEnded:
      return { kind: "ignored" }
    case PRODUCT_ERROR_CODES.notFound:
      return { kind: "gone" }
    case PRODUCT_ERROR_CODES.imageInvalid:
    case PRODUCT_ERROR_CODES.validationFailed:
      return failed("invalidImage")
    case PRODUCT_ERROR_CODES.payloadTooLarge:
      return failed("tooLarge")
    case PRODUCT_ERROR_CODES.imageLimitReached:
      return failed("limitReached", { stop: true, refetch: true })
    case PRODUCT_ERROR_CODES.imageStoreUnavailable:
      return failed("storeUnavailable", { stop: true, canRetry: true })
    case PRODUCT_ERROR_CODES.forbidden:
      return failed("forbidden", { stop: true })
    case CLIENT_ERROR_CODES.network:
    case CLIENT_ERROR_CODES.timeout:
      return { kind: "uncertain", reason: "connection" }
  }
  // Proxy chặn trước khi tới backend: không có body problem+json, và ảnh chắc chắn chưa được lưu.
  if (error.status === 413) return failed("tooLarge")
  return { kind: "uncertain", reason: "server" }
}

export type UploadEvent =
  | {
      type: "add"
      files: ReadonlyArray<{
        key: string
        fileName: string
        rejected: UploadReason | null
      }>
    }
  | { type: "start"; key: string }
  | { type: "progress"; key: string; progress: number | null }
  | { type: "saved"; key: string }
  | {
      type: "failed"
      key: string
      failure: Exclude<UploadFailure, { kind: "ignored" | "gone" }>
      traceId: string | null
    }
  /** Kết quả đọc lại danh sách ảnh của một tệp chưa rõ (`reconcileUncertain`). */
  | { type: "reconciled"; key: string; result: "failed" | "check" }
  | { type: "retry"; key: string }
  | { type: "dismiss"; key: string }
  | { type: "stop-all" }

const isRunning = (item: UploadItem) =>
  item.status === "queued" || item.status === "uploading"

const stopped = (item: UploadItem): UploadItem => ({
  ...item,
  status: "stopped",
  reason: "stopped",
  progress: null,
  canRetry: true,
})

export function uploadQueueReducer(
  items: readonly UploadItem[],
  event: UploadEvent
): readonly UploadItem[] {
  /** Đổi đúng một tệp đang ở trạng thái cho phép; sự kiện lạ hoặc về muộn thì giữ nguyên state. */
  const update = (
    from: ReadonlyArray<UploadItem["status"]>,
    change: (item: UploadItem) => UploadItem
  ) => {
    const key = "key" in event ? event.key : null
    return items.some((i) => i.key === key && from.includes(i.status))
      ? items.map((i) => (i.key === key ? change(i) : i))
      : items
  }

  switch (event.type) {
    case "add":
      if (event.files.length === 0) return items
      return [
        // Lượt chọn mới: bỏ các tệp đã xong của lượt trước, giữ tệp còn cần xử lý.
        ...items.filter((i) => i.status !== "saved" && i.status !== "rejected"),
        ...event.files.map(({ key, fileName, rejected }): UploadItem => ({
          key,
          fileName,
          status: rejected ? "rejected" : "queued",
          progress: null,
          reason: rejected,
          traceId: null,
          canRetry: false,
        })),
      ]
    case "start":
      return update(["queued"], (i) => ({
        ...i,
        status: "uploading",
        progress: null,
      }))
    case "progress":
      return update(["uploading"], (i) => ({ ...i, progress: event.progress }))
    case "saved":
      return update(["uploading"], (i) => ({
        ...i,
        status: "saved",
        progress: 1,
        reason: null,
        traceId: null,
        canRetry: false,
      }))
    case "failed": {
      const { failure } = event
      const next = update(["uploading"], (i) => ({
        ...i,
        status: failure.kind,
        progress: null,
        reason: failure.reason,
        traceId: event.traceId,
        canRetry: failure.kind === "failed" && failure.canRetry,
      }))
      if (next === items) return items
      return failure.kind === "uncertain" || failure.stop
        ? next.map((i) => (i.status === "queued" ? stopped(i) : i))
        : next
    }
    case "reconciled":
      return update(["uncertain", "failed"], (i) =>
        event.result === "check"
          ? { ...i, status: "check", reason: "maybeSaved", canRetry: true }
          : { ...i, status: "failed", canRetry: true }
      )
    case "retry":
      return update(["failed", "check", "stopped"], (i) =>
        i.canRetry
          ? {
              ...i,
              status: "queued",
              reason: null,
              traceId: null,
              canRetry: false,
            }
          : i
      )
    case "dismiss":
      return items.some((i) => i.key === event.key && !isRunning(i))
        ? items.filter((i) => i.key !== event.key)
        : items
    case "stop-all":
      return items.some(isRunning)
        ? items.map((i) => (isRunning(i) ? stopped(i) : i))
        : items
  }
}

/** Tệp cần tải tiếp theo; đang tải một tệp thì chưa có. */
export function nextUpload(items: readonly UploadItem[]): UploadItem | null {
  if (items.some((i) => i.status === "uploading")) return null
  return items.find((i) => i.status === "queued") ?? null
}

/** Còn tệp đang tải hoặc đang chờ: rời trang phải hỏi, khoá sắp xếp và gỡ ảnh. */
export function isQueueBusy(items: readonly UploadItem[]): boolean {
  return items.some(isRunning)
}

/**
 * Sau khi đọc lại danh sách ảnh: có ảnh không nằm trong số đã biết trước lúc gửi → có thể chính là tệp này, phải
 * để người dùng xem (`check`). Không đọc được (`null`) → chưa kết luận.
 */
export function reconcileUncertain(
  knownIds: ReadonlySet<number>,
  images: ReadonlyArray<Pick<ProductImage, "id">> | null
): "failed" | "check" | null {
  if (images === null) return null
  return images.some(({ id }) => !knownIds.has(id)) ? "check" : "failed"
}
