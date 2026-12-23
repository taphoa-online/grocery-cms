import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { applyImageOrder, planImageOrder } from "../lib/image-actions"
import type { AdminProduct } from "../lib/types"
import { handleProductError } from "./handle-product-error"
import { productApi } from "./product-api"
import { productKeys } from "./product-keys"

/**
 * Sắp xếp ảnh (research R12): đổi ngay trên màn hình; các lượt chạy nối tiếp nên tới máy chủ đúng thứ tự; lỗi thì
 * trả thứ tự trước lượt đó. Máy chủ đòi đủ mọi id nên không chạy cùng lúc với thêm / gỡ ảnh (nơi gọi khoá).
 */
export function useReorderImages(
  productId: number,
  { onGone }: { onGone: () => void }
) {
  const queryClient = useQueryClient()
  const detailKey = productKeys.detail(productId)
  const mutationKey = productKeys.reorderImages(productId)

  const setOrder = (orderedIds: readonly number[]) =>
    queryClient.setQueryData<AdminProduct>(
      detailKey,
      (product) =>
        product && {
          ...product,
          images: applyImageOrder(product.images, orderedIds),
        }
    )

  const reorder = useMutation({
    mutationKey,
    scope: { id: mutationKey.join("-") },
    mutationFn: (orderedIds: number[]) =>
      productApi.reorderImages(productId, { orderedIds }),
    onMutate: async (orderedIds) => {
      await queryClient.cancelQueries({ queryKey: detailKey })
      const before = queryClient
        .getQueryData<AdminProduct>(detailKey)
        ?.images.map((i) => i.id)
      setOrder(orderedIds)
      return { before }
    },
    onError: (_error, _orderedIds, context) => {
      if (context?.before) setOrder(context.before)
    },
    onSuccess: (_data, orderedIds) => {
      // Lượt cuối: đặt lại đúng thứ tự đã lưu, phòng khi một lượt trước lỗi và đã trả thứ tự cũ.
      if (queryClient.isMutating({ mutationKey }) === 1) setOrder(orderedIds)
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
  const isReordering = useIsMutating({ mutationKey }) > 0

  const send = (orderedIds: number[]) => {
    // mutateAsync: kéo hai lần liên tiếp thì lượt đầu lỗi vẫn phải báo.
    reorder.mutateAsync(orderedIds).catch((error: unknown) => {
      const decision = handleProductError(queryClient, error, "image-order", {
        productId,
        retry: () => send(orderedIds),
      })
      if (decision.kind === "gone") onGone()
    })
  }

  return {
    isReordering,
    /** Chuyển ảnh theo thứ tự đang thấy. Trả `false` khi không có gì đổi. */
    move: (from: number, to: number): boolean => {
      const images =
        queryClient.getQueryData<AdminProduct>(detailKey)?.images ?? []
      const orderedIds = planImageOrder(images, from, to)
      if (orderedIds) send(orderedIds)
      return orderedIds !== null
    },
  }
}

/** Gỡ một ảnh: máy chủ xoá hẳn, xong thì bỏ khỏi màn hình. */
export function useRemoveImage(productId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (imageId: number) => productApi.deleteImage(productId, imageId),
    onSuccess: (_data, imageId) => {
      queryClient.setQueryData<AdminProduct>(
        productKeys.detail(productId),
        (product) =>
          product && {
            ...product,
            images: product.images.filter((i) => i.id !== imageId),
          }
      )
      void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
    },
  })
}
