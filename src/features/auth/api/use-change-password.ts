import { useMutation } from "@tanstack/react-query"

import {
  buildChangePasswordBody,
  type PasswordValues,
} from "../lib/password-form"
import { createAuthApi } from "./auth-api"

const authApi = createAuthApi()

/**
 * Đổi mật khẩu (FR-024–FR-027). 204 → phiên hiện tại giữ nguyên (backend chỉ thu hồi các thiết bị khác), không cần
 * invalidate query nào. Lỗi để trang đọc bằng `mapPasswordError`.
 */
export function useChangePassword() {
  return useMutation({
    mutationFn: (values: PasswordValues) =>
      authApi.changePassword(buildChangePasswordBody(values)),
  })
}
