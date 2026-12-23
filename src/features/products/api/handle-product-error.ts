import type { QueryClient } from "@tanstack/react-query"

import { notify } from "@/components/patterns/notify"
import { categoryKeys } from "@/features/categories/api/category-keys"
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { t } from "@/locales"

import { mapProductError } from "../lib/product-errors"
import type {
  ProductErrorDecision,
  ProductOperation,
  ProductRefetch,
} from "../lib/types"
import { productKeys } from "./product-keys"

/** Tải lại đúng phần dữ liệu mà quyết định yêu cầu. */
function refetchFor(
  queryClient: QueryClient,
  refetch: ProductRefetch,
  productId: number | null
) {
  if (refetch === "none") return
  if (refetch === "categories")
    void queryClient.invalidateQueries({ queryKey: categoryKeys.all })
  else if (refetch === "lists")
    void queryClient.invalidateQueries({ queryKey: productKeys.lists() })
  else if (productId !== null)
    void queryClient.invalidateQueries({
      queryKey: productKeys.detail(productId),
    })
}

/**
 * Phần chung khi một thao tác sản phẩm lỗi: tải lại dữ liệu liên quan, hiện toast nếu quyết định là toast. Trả
 * quyết định để nơi gọi xử lý phần còn lại (lỗi ô, xung đột, đã bị xoá).
 */
export function handleProductError(
  queryClient: QueryClient,
  error: unknown,
  op: ProductOperation,
  { productId = null, retry }: { productId?: number | null; retry?: () => void }
): ProductErrorDecision {
  const { decision, refetch } = mapProductError(toApiErrorLike(error), op)
  refetchFor(queryClient, refetch, productId)
  if (decision.kind === "toast")
    notify.danger(t.products.errors[decision.messageKey], {
      traceId: decision.traceId,
      action:
        decision.retry && retry
          ? { label: t.common.retry, onClick: retry }
          : undefined,
    })
  return decision
}
