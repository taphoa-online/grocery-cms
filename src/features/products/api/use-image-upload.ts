import { useEffect, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { notify } from "@/components/patterns/notify"
import { isApiError } from "@/lib/api/api-error"
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { t } from "@/locales"

import { checkImageFiles } from "../lib/image-files"
import { PRODUCT_ERROR_CODES } from "../lib/product-errors"
import type { AdminProduct, ProductImage, UploadItem } from "../lib/types"
import {
  isQueueBusy,
  nextUpload,
  reconcileUncertain,
  uploadFailure,
  uploadQueueReducer,
  type UploadEvent,
} from "../lib/upload-queue"
import { uploadStatusText } from "../lib/upload-text"
import { productApi } from "./product-api"
import { productKeys } from "./product-keys"
import { useFetchLatestProduct } from "./use-product-mutations"

/**
 * Tải ảnh lần lượt từng tệp (research R10, R11). Quyết định nằm ở lib/upload-queue.ts; ở đây chỉ gọi API, cập nhật
 * cache và huỷ request khi rời trang. Mất phản hồi thì đọc lại danh sách ảnh trước, không tự gửi lại.
 */
export function useImageUpload(
  productId: number,
  { onGone }: { onGone: () => void }
) {
  const queryClient = useQueryClient()
  const fetchLatest = useFetchLatestProduct()
  const [items, setItems] = useState<readonly UploadItem[]>([])
  const [isChecking, setIsChecking] = useState(false)
  const [announcement, setAnnouncement] = useState("")

  /** Bản mới nhất của `items`: vòng lặp tải chạy qua nhiều lần render. */
  const latestItems = useRef<readonly UploadItem[]>([])
  const files = useRef(new Map<string, File>())
  /** Id ảnh đã biết trước khi gửi từng tệp, để nhận ra ảnh lạ khi mất phản hồi. */
  const knownIds = useRef(new Map<string, Set<number>>())
  const nextKey = useRef(0)
  const isPumping = useRef(false)
  const abort = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    abort.current = controller
    return () => controller.abort()
  }, [])

  const detailKey = productKeys.detail(productId)
  const cachedImages = () =>
    queryClient.getQueryData<AdminProduct>(detailKey)?.images ?? []

  const apply = (event: UploadEvent) => {
    latestItems.current = uploadQueueReducer(latestItems.current, event)
    setItems(latestItems.current)
    if (
      event.type === "saved" ||
      event.type === "failed" ||
      event.type === "reconciled"
    ) {
      const item = latestItems.current.find((i) => i.key === event.key)
      if (item)
        setAnnouncement(
          t.products.images.announce(item.fileName, uploadStatusText(item))
        )
    }
  }

  const gone = () => {
    apply({ type: "stop-all" })
    onGone()
  }

  /** Đọc lại ảnh từ máy chủ; `null` khi không đọc được, `"gone"` khi sản phẩm không còn. */
  const readImages = async (): Promise<ProductImage[] | "gone" | null> => {
    try {
      return (await fetchLatest(productId)).images
    } catch (error) {
      return isApiError(error) && error.code === PRODUCT_ERROR_CODES.notFound
        ? "gone"
        : null
    }
  }

  const store = (key: string, image: ProductImage) => {
    queryClient.setQueryData<AdminProduct>(
      detailKey,
      (product) =>
        product && {
          ...product,
          images: [...product.images.filter((i) => i.id !== image.id), image],
        }
    )
    void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    // Ảnh này là của tệp vừa xong: đừng tính là "ảnh lạ" của tệp khác còn chưa rõ kết quả.
    for (const ids of knownIds.current.values()) ids.add(image.id)
    knownIds.current.delete(key)
    files.current.delete(key)
  }

  /** So ảnh trên máy chủ với lúc trước khi gửi. `unread` = chưa đọc được; `stopped` = đã rời trang / đã bị xoá. */
  const reconcile = async (
    key: string
  ): Promise<"failed" | "check" | "unread" | "stopped"> => {
    const images = await readImages()
    if (abort.current?.signal.aborted) return "stopped"
    if (images === "gone") {
      gone()
      return "stopped"
    }
    const result = reconcileUncertain(
      knownIds.current.get(key) ?? new Set(cachedImages().map((i) => i.id)),
      images
    )
    if (result) apply({ type: "reconciled", key, result })
    return result ?? "unread"
  }

  /** Trả `false` khi phải dừng cả hàng đợi. */
  const uploadOne = async (key: string, signal: AbortSignal) => {
    const file = files.current.get(key)
    if (!file) return false
    apply({ type: "start", key })
    knownIds.current.set(key, new Set(cachedImages().map((i) => i.id)))
    let lastPercent = -1
    try {
      const image = await productApi.uploadImage(productId, file, {
        signal,
        onProgress: (progress) => {
          const percent = progress === null ? -1 : Math.round(progress * 100)
          if (percent === lastPercent) return
          lastPercent = percent
          apply({ type: "progress", key, progress })
        },
      })
      store(key, image)
      apply({ type: "saved", key })
      return true
    } catch (error) {
      if (signal.aborted) return false
      const failure = uploadFailure(toApiErrorLike(error))
      if (failure.kind === "ignored") {
        apply({ type: "stop-all" })
        return false
      }
      if (failure.kind === "gone") {
        gone()
        return false
      }
      apply({
        type: "failed",
        key,
        failure,
        traceId: isApiError(error) ? error.traceId : null,
      })
      if (failure.kind === "uncertain") await reconcile(key)
      else if (failure.refetch)
        void queryClient.invalidateQueries({ queryKey: detailKey })
      return true
    }
  }

  const pump = async () => {
    const signal = abort.current?.signal
    if (isPumping.current || !signal) return
    isPumping.current = true
    try {
      while (!signal.aborted) {
        const next = nextUpload(latestItems.current)
        if (!next || !(await uploadOne(next.key, signal))) break
      }
    } finally {
      isPumping.current = false
    }
  }

  /** Chạy một việc đọc lại ảnh; mỗi lúc một việc. */
  const whileChecking = async (work: () => Promise<void>) => {
    if (isChecking) return
    setIsChecking(true)
    try {
      await work()
    } finally {
      setIsChecking(false)
    }
  }

  return {
    items,
    announcement,
    isBusy: isQueueBusy(items) || isChecking,
    /** Còn tệp đang tải hoặc đang chờ: rời trang phải hỏi. */
    isUnfinished: isQueueBusy(items),
    add: (selected: readonly File[]) => {
      const waiting = latestItems.current.filter(
        (i) => i.status === "queued" || i.status === "uploading"
      ).length
      const reasons = checkImageFiles(selected, cachedImages().length + waiting)
      setAnnouncement(
        selected
          .flatMap((file, i) => {
            const reason = reasons[i]
            return reason
              ? [
                  t.products.images.announce(
                    file.name,
                    t.products.images.reasons[reason]
                  ),
                ]
              : []
          })
          .join(" ")
      )
      apply({
        type: "add",
        files: selected.map((file, i) => {
          const key = `file-${nextKey.current++}`
          if (!reasons[i]) files.current.set(key, file)
          return { key, fileName: file.name, rejected: reasons[i] }
        }),
      })
      void pump()
    },
    /** "Kiểm tra lại": chỉ đọc lại danh sách ảnh, không gửi tệp. */
    recheck: (key: string) =>
      void whileChecking(async () => {
        if ((await reconcile(key)) === "unread")
          notify.danger(t.products.images.readFailed)
      }),
    /** "Thử lại": luôn đọc lại ảnh trước (FR-031), vừa thấy ảnh lạ thì hỏi người dùng thay vì gửi. */
    retry: (key: string) =>
      void whileChecking(async () => {
        const item = latestItems.current.find((i) => i.key === key)
        if (item?.status === "failed" && knownIds.current.has(key)) {
          const result = await reconcile(key)
          if (result === "unread") notify.danger(t.products.images.readFailed)
          if (result !== "failed") return
        } else {
          const images = await readImages()
          if (abort.current?.signal.aborted) return
          if (images === "gone") return gone()
          if (images === null) {
            notify.danger(t.products.images.readFailed)
            return
          }
        }
        apply({ type: "retry", key })
        void pump()
      }),
    dismiss: (key: string) => {
      files.current.delete(key)
      knownIds.current.delete(key)
      apply({ type: "dismiss", key })
    },
  }
}

export type ImageUpload = ReturnType<typeof useImageUpload>
