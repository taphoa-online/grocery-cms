import { useRef } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { notify } from "@/components/patterns/notify"
import { t } from "@/locales"

import { mergeProduct } from "../lib/product-cache"
import { toggleConflictOutcome } from "../lib/product-errors"
import { buildVisibilityBody } from "../lib/product-form"
import type {
  AdminProduct,
  ProductListItem,
  UpdateProductBody,
  UpdateStockBody,
} from "../lib/types"
import { handleProductError } from "./handle-product-error"
import { productApi } from "./product-api"
import { productKeys } from "./product-keys"

/*
 * Mutation sản phẩm. Phản hồi đã là bản mới nhất nên đặt thẳng vào `detail` và chỉ làm cũ `lists()` (research R6).
 * Không thử lại tự động (mặc định của app).
 */

/** Đặt bản vừa lưu vào cache chi tiết và làm cũ danh sách. */
export function useStoreProduct() {
  const queryClient = useQueryClient()
  return (saved: AdminProduct) => {
    queryClient.setQueryData<AdminProduct>(
      productKeys.detail(saved.id),
      (cached) => mergeProduct(cached, saved)
    )
    void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
  }
}

/** Ghi nhớ sản phẩm vừa lưu ở trang tạo / sửa, để danh sách làm nổi bật dòng khi quay lại (FR-019). */
export function useMarkSaved() {
  const queryClient = useQueryClient()
  return (id: number) => {
    queryClient.setQueryData(productKeys.lastSaved(), id)
  }
}

export function useCreateProduct() {
  const store = useStoreProduct()
  const markSaved = useMarkSaved()
  return useMutation({
    mutationFn: productApi.createProduct,
    onSuccess: (created) => {
      store(created)
      markSaved(created.id)
    },
  })
}

export function useUpdateProduct() {
  const store = useStoreProduct()
  const markSaved = useMarkSaved()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateProductBody }) =>
      productApi.updateProduct(id, body),
    onSuccess: (saved) => {
      store(saved)
      markSaved(saved.id)
    },
  })
}

/** Chỉnh tồn: chỉ cập nhật cache. Form thông tin đang mở giữ nguyên giá trị và `version` của nó (research R6). */
export function useUpdateStock() {
  const store = useStoreProduct()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateStockBody }) =>
      productApi.updateStock(id, body),
    onSuccess: store,
  })
}

/** Xoá hẳn. Chờ danh sách tải lại xong mới coi là xong. */
export function useDeleteProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => productApi.deleteProduct(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: productKeys.detail(id) })
      return queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}

/** Đọc bản mới nhất ngay bây giờ: không dùng cache, không thử lại. */
export function useFetchLatestProduct() {
  const queryClient = useQueryClient()
  return (id: number) =>
    queryClient.fetchQuery({
      queryKey: productKeys.detail(id),
      queryFn: ({ signal }) => productApi.fetchProduct(id, signal),
      staleTime: 0,
      retry: false,
    })
}

/**
 * Ẩn/hiện từ menu dòng (research R5). Dòng danh sách không có mô tả nên luôn đọc chi tiết trước; đọc lỗi thì
 * không gửi gì. Gặp 409 thì không gửi lại: đọc bản mới rồi báo theo `toggleConflictOutcome`.
 */
export function useToggleProductVisibility(onFlash: (id: number) => void) {
  const queryClient = useQueryClient()
  const fetchLatest = useFetchLatestProduct()
  const store = useStoreProduct()
  const running = useRef(new Set<number>())
  const texts = t.products.visibilityChange

  const report = (id: number, message: string) => {
    notify.success(message)
    onFlash(id)
  }

  const run = async (
    { id, name }: ProductListItem,
    next: boolean,
    retry: () => void
  ) => {
    const fail = (error: unknown) => {
      const decision = handleProductError(queryClient, error, "toggle", {
        retry,
      })
      if (decision.kind === "gone")
        notify.danger(t.products.errors.notFound, {
          traceId: decision.traceId,
        })
      return decision
    }

    let latest: AdminProduct
    try {
      latest = await fetchLatest(id)
    } catch (error) {
      fail(error)
      return
    }
    if (latest.visible === next) {
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
      report(id, next ? texts.alreadyShown(name) : texts.alreadyHidden(name))
      return
    }

    try {
      store(
        await productApi.updateProduct(id, buildVisibilityBody(latest, next))
      )
      report(id, next ? texts.shown(name) : texts.hidden(name))
    } catch (error) {
      if (fail(error).kind !== "conflict") return
      let current: AdminProduct
      try {
        current = await fetchLatest(id)
      } catch (rereadError) {
        fail(rereadError)
        return
      }
      if (toggleConflictOutcome(next, current) === "already-applied")
        report(id, next ? texts.alreadyShown(name) : texts.alreadyHidden(name))
      else {
        notify.info(texts.changed(name))
        onFlash(id)
      }
    }
  }

  const toggle = (product: ProductListItem, next: boolean) => {
    // Một dòng chỉ một lượt mỗi lúc: bấm đúp hoặc bấm tiếp khi chưa xong thì bỏ qua.
    if (running.current.has(product.id)) return
    running.current.add(product.id)
    void run(product, next, () => toggle(product, next)).finally(() =>
      running.current.delete(product.id)
    )
  }
  return toggle
}
