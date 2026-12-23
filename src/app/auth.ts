import { createQueryClient } from "@/app/query-client"
import { createAuthApi } from "@/features/auth/api/auth-api"
import { createAuthChannel } from "@/features/auth/session/auth-channel"
import { createAuthSession } from "@/features/auth/session/auth-session"
import { authBridge } from "@/lib/api/client"

/**
 * Gốc nối dây của đăng nhập (research R2, R8): tạo phiên, gắn vào tầng gọi API, xoá cache dữ liệu quản trị
 * khi phiên kết thúc. Chạy một lần khi nạp module, ngoài React (StrictMode không làm gọi trùng).
 */
export const queryClient = createQueryClient()

export const authSession = createAuthSession({
  authApi: createAuthApi(),
  clock: Date.now,
  onSessionEnded: () => queryClient.clear(),
  initialState: { status: "signed-out", reason: "none" },
  channel: createAuthChannel(),
})

authBridge.connect(authSession)
