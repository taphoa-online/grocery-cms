import { useMutation } from "@tanstack/react-query"

import { buildLoginBody, type LoginValues } from "../lib/login-form"
import { useAuthSession } from "../session/use-auth"

/**
 * Đăng nhập (FR-003). Store tự đọc `TokenResponse` (`toSession`) và chuyển sang `signed-in`; phản hồi sai định
 * dạng → lỗi `UNEXPECTED_RESPONSE`, trạng thái không đổi. Lỗi để trang đọc bằng `mapLoginError`.
 */
export function useLogin() {
  const session = useAuthSession()
  return useMutation({
    mutationFn: (values: LoginValues) => session.login(buildLoginBody(values)),
  })
}
