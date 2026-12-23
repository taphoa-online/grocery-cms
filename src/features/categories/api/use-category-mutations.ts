import { useMutation, useQueryClient } from "@tanstack/react-query"

import { notify } from "@/components/patterns/notify"
import { toApiErrorLike } from "@/lib/api/to-api-error"
import { t } from "@/locales"

import { mapCategoryError, toggleConflictOutcome } from "../lib/category-errors"
import { buildUpdatePayload, toFormValues } from "../lib/category-form"
import {
  applyLevelOrder,
  findCategory,
  planLevelMove,
  planStepMove,
} from "../lib/category-tree"
import type {
  AdminCategory,
  CategoryTree,
  LevelMove,
  ReorderBody,
  UpdateCategoryBody,
} from "../lib/types"
import { categoryApi } from "./category-api"
import { categoryKeys } from "./category-keys"

/*
 * Mutation danh mục. Thành công → tải lại cây (chờ xong mới coi là xong để dòng mới/đã sửa có sẵn khi khung
 * đóng). Không thử lại (mặc định của app) để không tạo trùng.
 */

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: categoryApi.createCategory,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}

export function useUpdateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateCategoryBody }) =>
      categoryApi.updateCategory(id, body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}

/** Xoá hẳn một danh mục (không có con). Thành công → tải lại cây. Không thử lại tự động. */
export function useRemoveCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => categoryApi.deleteCategory(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
  })
}

/** "Tải bản mới nhất" khi xung đột: luôn gọi lại GET chi tiết (staleTime 0), không thử lại (research R6). */
export function useFetchLatestCategory() {
  const queryClient = useQueryClient()
  return (id: number) =>
    queryClient.fetchQuery({
      queryKey: categoryKeys.detail(id),
      queryFn: ({ signal }) => categoryApi.fetchCategory(id, signal),
      staleTime: 0,
      retry: false,
    })
}

/**
 * Ẩn/hiện từ menu dòng (contracts/ui-states.md mục 3). Body dựng từ dòng trong cây: mọi trường khác giữ
 * nguyên. Gặp 409 thì **không gửi lại**: tải cây mới, `toggleConflictOutcome` quyết định câu báo (research R7).
 */
export function useToggleVisibility(onFlash: (id: number) => void) {
  const queryClient = useQueryClient()
  const update = useUpdateCategory()
  const texts = t.categories.visibilityChange

  const fetchTree = () =>
    queryClient.fetchQuery({
      queryKey: categoryKeys.tree(),
      queryFn: ({ signal }) => categoryApi.fetchCategoryTree(signal),
      staleTime: 0,
    })

  const onConflict = async (node: AdminCategory, next: boolean) => {
    let latest: AdminCategory | null
    try {
      latest = findCategory(await fetchTree(), node.id)?.category ?? null
    } catch {
      notify.danger(t.categories.refreshFailed)
      return
    }
    const outcome = toggleConflictOutcome(next, latest)
    if (outcome === "already-applied")
      notify.success(
        next ? texts.alreadyShown(node.name) : texts.alreadyHidden(node.name)
      )
    else if (outcome === "changed") notify.info(texts.changed(node.name))
    else notify.danger(t.categories.errors.notFound)
    if (latest) onFlash(node.id)
  }

  const toggle = (node: AdminCategory, next: boolean) => {
    // mutateAsync (không phải mutate + callback): callback theo lượt của mutate chỉ chạy cho lượt gọi cuối,
    // ẩn/hiện hai dòng liên tiếp sẽ mất toast của dòng đầu.
    update
      .mutateAsync({
        id: node.id,
        body: buildUpdatePayload(
          { ...toFormValues(node), visible: next },
          node.version
        ),
      })
      .then(
        () => {
          notify.success(
            next ? texts.shown(node.name) : texts.hidden(node.name)
          )
          onFlash(node.id)
        },
        (error: unknown) => {
          const { decision, refetchTree } = mapCategoryError(
            toApiErrorLike(error),
            "toggle"
          )
          if (decision.kind === "conflict") {
            void onConflict(node, next)
            return
          }
          if (refetchTree)
            void queryClient.invalidateQueries({ queryKey: categoryKeys.all })
          if (decision.kind === "gone")
            notify.danger(t.categories.errors.notFound, {
              traceId: decision.traceId,
            })
          else if (decision.kind === "toast")
            notify.danger(t.categories.errors[decision.messageKey], {
              traceId: decision.traceId,
              action: decision.retry
                ? { label: t.common.retry, onClick: () => toggle(node, next) }
                : undefined,
            })
        }
      )
  }

  return toggle
}

/**
 * Sắp xếp một cấp (research R4): cập nhật lạc quan ngay; các lượt cùng `scope` chạy nối tiếp nên hai lần thả
 * nhanh tới server đúng thứ tự; lỗi thì trả ảnh chụp trước lượt đó; chỉ tải lại cây khi là lượt cuối trong
 * hàng đợi (không nhấp nháy giữa các lần thả, cuối cùng hiện thứ tự thật — lượt sau thắng).
 */
export function useReorderLevel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: categoryKeys.reorder(),
    scope: { id: "category-order" },
    mutationFn: (body: ReorderBody) => categoryApi.reorderLevel(body),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: categoryKeys.tree() })
      const snapshot = queryClient.getQueryData<CategoryTree>(
        categoryKeys.tree()
      )
      if (snapshot)
        queryClient.setQueryData(
          categoryKeys.tree(),
          applyLevelOrder(snapshot, body)
        )
      return { snapshot }
    },
    onError: (_error, _body, context) => {
      if (context?.snapshot)
        queryClient.setQueryData(categoryKeys.tree(), context.snapshot)
    },
    onSettled: (_data, error) => {
      // Lỗi: nơi gọi quyết định có tải lại không (mapCategoryError → refetchTree; mất mạng thì không, để khỏi
      // báo thêm lỗi tải lại). Lượt đang kết thúc vẫn được đếm: còn đúng 1 = không còn lượt nào chờ phía sau.
      if (
        !error &&
        queryClient.isMutating({ mutationKey: categoryKeys.reorder() }) === 1
      )
        return queryClient.invalidateQueries({ queryKey: categoryKeys.all })
    },
  })
}

/**
 * Sắp xếp từ kéo thả, bàn phím và "Chuyển lên/xuống" — cùng một đường lưu. Thứ tự tính trên cây đang hiển
 * thị (đã gồm các lượt lạc quan trước đó). Câu "Đã chuyển …" đọc qua `onAnnounce` ngay khi thứ tự đổi trên
 * màn hình; lỗi thì thứ tự đã được trả lại (useReorderLevel) và báo bằng toast theo mapCategoryError.
 */
export function useReorder(onAnnounce: (text: string) => void) {
  const queryClient = useQueryClient()
  const reorder = useReorderLevel()
  const texts = t.categories.reorder

  const currentTree = () =>
    queryClient.getQueryData<CategoryTree>(categoryKeys.tree()) ?? []

  const send = (move: LevelMove) => {
    const level = move.levelParent?.name ?? texts.rootLevel
    const announce = move.direction === "up" ? texts.movedUp : texts.movedDown
    onAnnounce(announce(move.moved.name, move.position, level))

    reorder.mutateAsync(move.body).catch((error: unknown) => {
      const { decision, refetchTree } = mapCategoryError(
        toApiErrorLike(error),
        "reorder"
      )
      if (decision.kind === "none") return
      if (refetchTree)
        void queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      const toast =
        decision.kind === "toast"
          ? decision
          : { messageKey: "server" as const, retry: false, traceId: null }
      notify.danger(t.categories.errors[toast.messageKey], {
        traceId: toast.traceId,
        action: toast.retry
          ? { label: t.common.retry, onClick: () => send(move) }
          : undefined,
      })
    })
  }

  return {
    /** Kéo thả / bàn phím: chỉ số trong cấp trước và sau khi thả. */
    moveWithin: (levelParentId: number | null, from: number, to: number) => {
      const move = planLevelMove(currentTree(), levelParentId, from, to)
      if (move) send(move)
    },
    /** Menu dòng: một bước lên hoặc xuống. */
    moveStep: (id: number, direction: "up" | "down") => {
      const move = planStepMove(currentTree(), id, direction)
      if (move) send(move)
    },
  }
}
