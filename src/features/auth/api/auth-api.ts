import { api, type Api } from "@/lib/api/client"

import type { ChangePasswordBody, LoginBody } from "../lib/types"

/**
 * Lời gọi API đăng nhập (contracts/auth-api.md). Không logic: body trả về để thô (`unknown`), nơi gọi đọc
 * bằng hàm pure (`toSession`, `toAdminAccount`) để phản hồi sai định dạng không lọt vào trạng thái.
 */
export function createAuthApi(client: Api = api) {
  return {
    login: (body: LoginBody) => client.post<unknown>("/admin/auth/login", body),
    refresh: () => client.post<unknown>("/admin/auth/refresh"),
    logout: () => client.post<void>("/admin/auth/logout"),
    me: (signal?: AbortSignal) =>
      client.get<unknown>("/admin/auth/me", { signal }),
    changePassword: (body: ChangePasswordBody) =>
      client.put<void>("/admin/auth/password", body),
  }
}

export type AuthApi = ReturnType<typeof createAuthApi>
