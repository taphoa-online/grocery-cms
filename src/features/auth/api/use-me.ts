import { useQuery } from "@tanstack/react-query"

import { toAdminAccount } from "../lib/session-mapping"
import type { AdminAccount } from "../lib/types"
import { unexpectedResponse } from "../session/auth-session"
import { useAuth } from "../session/use-auth"
import { createAuthApi } from "./auth-api"
import { authKeys } from "./auth-keys"

const authApi = createAuthApi()

/**
 * Tài khoản đang đăng nhập (FR-020). Hiện ngay tên từ phản hồi đăng nhập / gia hạn (`initialData`), rồi hỏi
 * `/me` một lần để có tên mới nhất (`initialDataUpdatedAt: 0` → coi dữ liệu đầu là cũ). Chỉ chạy khi đã đăng
 * nhập; `/me` lỗi thì vẫn giữ tên đang có (TanStack Query không xoá `data` khi lỗi).
 */
export function useMe() {
  const auth = useAuth()
  const account = auth.status === "signed-in" ? auth.session.account : null

  return useQuery<AdminAccount>({
    queryKey: authKeys.me(),
    queryFn: async ({ signal }) => {
      const parsed = toAdminAccount(await authApi.me(signal))
      if (!parsed) throw unexpectedResponse()
      return parsed
    },
    enabled: account !== null,
    initialData: account ?? undefined,
    initialDataUpdatedAt: 0,
  })
}
