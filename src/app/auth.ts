import { createQueryClient } from "@/app/query-client"
import { createAuthApi } from "@/features/auth/api/auth-api"
import { createAuthChannel } from "@/features/auth/session/auth-channel"
import { createAuthSession } from "@/features/auth/session/auth-session"
import { createInteractionTracker } from "@/features/auth/session/interaction-tracker"
import { authBridge } from "@/lib/api/client"

/**
 * Gốc nối dây của đăng nhập (research R2, R8): tạo phiên, gắn vào tầng gọi API, xoá cache dữ liệu quản trị
 * khi phiên kết thúc. Tạo một lần khi nạp module, ngoài React (StrictMode không làm gọi trùng). Việc có tác
 * dụng phụ (nghe tương tác, gọi `/refresh`) nằm ở `startAuth()` do `main.tsx` gọi — test nạp module này
 * không gọi mạng.
 */
export const queryClient = createQueryClient()

const tracker = createInteractionTracker(window, Date.now)

export const authSession = createAuthSession({
  authApi: createAuthApi(),
  clock: Date.now,
  onSessionEnded: () => queryClient.clear(),
  initialState: { status: "restoring" },
  channel: createAuthChannel(),
  tracker,
})

authBridge.connect(authSession)

/** Bắt đầu theo dõi tương tác và khôi phục đăng nhập bằng cookie (FR-007). Gọi một lần trước khi render. */
export function startAuth(): void {
  tracker.start()
  void authSession.restore()
}
