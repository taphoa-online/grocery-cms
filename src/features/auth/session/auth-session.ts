import { ApiError, CLIENT_ERROR_CODES, isApiError } from "@/lib/api/api-error"
import type { RecoverResult } from "@/lib/api/auth-bridge"
import { createSingleFlight } from "@/lib/async/single-flight"

import type { AuthApi } from "../api/auth-api"
import { parseAuthChannelMessage } from "../lib/channel-message"
import {
  authReducer,
  type AuthEvent,
  type AuthState,
  type SignedOutReason,
} from "../lib/auth-state"
import {
  PROACTIVE_RETRY_MS,
  proactiveRefreshDelayMs,
  shouldRefreshProactively,
} from "../lib/proactive-refresh"
import {
  classifyRefreshFailure,
  refreshRetryDecision,
} from "../lib/refresh-policy"
import { toSession } from "../lib/session-mapping"
import type { LoginBody, Session } from "../lib/types"
import type { AuthChannel } from "./auth-channel"

type TimerHandle = unknown

export type AuthSessionDeps = {
  authApi: AuthApi
  /** Giờ hiện tại (ms). Test truyền đồng hồ giả. */
  clock: () => number
  /** Gọi một lần mỗi khi phiên kết thúc (xoá cache dữ liệu quản trị). */
  onSessionEnded?: () => void
  initialState?: AuthState
  /** Chờ giữa các lần gia hạn lại sau 409. */
  sleep?: (ms: number) => Promise<void>
  setTimer?: (fn: () => void, ms: number) => TimerHandle
  clearTimer?: (handle: TimerHandle) => void
  /** Lần tương tác gần nhất (gia hạn chủ động, Q2). Không có → không gia hạn chủ động. */
  tracker?: {
    lastInteractionAt(): number | null
    /** Gọi một lần ở lần tương tác kế tiếp; trả hàm huỷ. */
    onNextInteraction(listener: () => void): () => void
  }
  /** Kênh giữa các tab: phát / nhận tin đăng xuất (Q3). */
  channel?: AuthChannel
}

/** Phản hồi đăng nhập / gia hạn / `/me` thiếu trường bắt buộc. */
export function unexpectedResponse(): ApiError {
  return new ApiError({
    status: 200,
    code: CLIENT_ERROR_CODES.unexpectedResponse,
    title: null,
    detail: null,
    fieldErrors: [],
    traceId: null,
  })
}

type RefreshOutcome =
  | { ok: true; session: Session }
  | {
      ok: false
      reason: "expired" | "no-session" | "transient"
      error: unknown
    }

/**
 * Phiên đăng nhập ngoài React (research R1, R4, R5, R8). Mọi đổi trạng thái đi qua `authReducer`; React đọc
 * bằng `useSyncExternalStore` (`getSnapshot` + `subscribe`), interceptor đọc thẻ bằng `getAccessToken` và gia
 * hạn bằng `recover` (dùng chung một lần cho mọi lời gọi đồng thời).
 */
export function createAuthSession({
  authApi,
  clock,
  onSessionEnded,
  initialState = { status: "signed-out", reason: "none" },
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (handle) =>
    clearTimeout(handle as ReturnType<typeof setTimeout>),
  tracker,
  channel,
}: AuthSessionDeps) {
  let state = initialState
  let timer: TimerHandle | null = null
  let stopWaiting: (() => void) | null = null
  const listeners = new Set<() => void>()

  function cancelProactive() {
    if (timer !== null) clearTimer(timer)
    timer = null
    stopWaiting?.()
    stopWaiting = null
  }

  /**
   * Tới giờ kiểm: vừa có tương tác thì gia hạn; không thì chờ lần tương tác kế tiếp rồi gia hạn ngay. Không chờ
   * thì người dùng nghỉ vài phút rồi gõ form dài sẽ hết phiên giữa chừng (SC-010). Không ai chạm thì không gia
   * hạn, phiên tự hết ở máy chủ (SC-011).
   */
  function checkProactive() {
    timer = null
    if (state.status !== "signed-in") return
    const active = shouldRefreshProactively({
      now: clock(),
      lastInteractionAt: tracker?.lastInteractionAt() ?? null,
      idleWindowMs: state.session.lifetimeMs,
    })
    if (active) {
      void flight.run()
      return
    }
    stopWaiting =
      tracker?.onNextInteraction(() => {
        stopWaiting = null
        void flight.run()
      }) ?? null
  }

  /** Hẹn giờ kiểm gia hạn chủ động cho thẻ hiện tại. */
  function scheduleProactive(session: Session) {
    cancelProactive()
    const delay = proactiveRefreshDelayMs({
      expiresAt: session.expiresAt,
      lifetimeMs: session.lifetimeMs,
      now: clock(),
    })
    if (delay === null) return
    timer = setTimer(checkProactive, delay)
  }

  function dispatch(event: AuthEvent) {
    const prev = state
    const next = authReducer(prev, event)
    if (next === prev) return
    state = next
    if (next.status === "signed-in") scheduleProactive(next.session)
    else cancelProactive()
    if (prev.status !== "signed-out" && next.status === "signed-out")
      onSessionEnded?.()
    listeners.forEach((listener) => listener())
  }

  /** Gọi `/refresh`, 409 thì chờ rồi thử lại (FR-015). Trả phiên mới hoặc loại lỗi kèm lỗi gốc. */
  async function refreshWithRetry(): Promise<RefreshOutcome> {
    for (let retries = 0; ; retries++) {
      try {
        const body = await authApi.refresh()
        const session = toSession(body, clock())
        return session
          ? { ok: true, session }
          : { ok: false, reason: "transient", error: unexpectedResponse() }
      } catch (error) {
        const kind = classifyRefreshFailure(error)
        if (kind !== "retry") return { ok: false, reason: kind, error }
        const decision = refreshRetryDecision(retries)
        if (!decision.retry) return { ok: false, reason: "no-session", error }
        await sleep(decision.delayMs)
      }
    }
  }

  /**
   * Một lần gia hạn (dùng chung): cập nhật trạng thái TRƯỚC khi trả kết quả, để khi request đang chờ nhận
   * `SESSION_ENDED` thì app đã chuyển sang trang đăng nhập (research R6).
   */
  const flight = createSingleFlight(async (): Promise<RecoverResult> => {
    const outcome = await refreshWithRetry()
    if (outcome.ok) {
      dispatch({ type: "TOKEN_REFRESHED", session: outcome.session })
      // Đã đăng xuất trong lúc chờ: reducer bỏ qua thẻ về muộn.
      return state.status === "signed-in"
        ? { ok: true, accessToken: state.session.accessToken }
        : { ok: false, reason: "no-session", error: null }
    }
    if (outcome.reason === "expired")
      dispatch({ type: "SESSION_ENDED", reason: "session-expired" })
    else if (outcome.reason === "no-session")
      dispatch({ type: "SESSION_ENDED", reason: "none" })
    else if (state.status === "restoring")
      dispatch({
        type: "RESTORE_FAILED",
        traceId: isApiError(outcome.error) ? outcome.error.traceId : null,
      })
    else if (
      state.status === "signed-in" &&
      timer === null &&
      stopWaiting === null
    )
      timer = setTimer(checkProactive, PROACTIVE_RETRY_MS)
    return outcome
  })

  // Tab khác đăng xuất → kết thúc phiên ở đây ngay, không gọi máy chủ (phiên đã bị thu hồi).
  channel?.subscribe((data) => {
    if (parseAuthChannelMessage(data))
      dispatch({ type: "SESSION_ENDED", reason: "logged-out" })
  })

  return {
    getSnapshot: (): AuthState => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getAccessToken: (): string | null =>
      state.status === "signed-in" ? state.session.accessToken : null,

    /** Lần thao tác gần nhất trong tab: việc chạy nền phải ngừng khi không còn ai dùng, để phiên tự hết hạn. */
    lastInteractionAt: (): number | null =>
      tracker?.lastInteractionAt() ?? null,
    /** Gọi một lần ở lần thao tác kế tiếp; trả hàm huỷ. */
    onNextInteraction: (listener: () => void): (() => void) =>
      tracker?.onNextInteraction(listener) ?? (() => {}),

    /**
     * Khôi phục đăng nhập khi mở trang (gọi một lần ngoài React) hoặc khi bấm "Thử lại" ở màn hình không kết
     * nối được. Gọi trùng → dùng chung một request.
     */
    async restore(): Promise<void> {
      if (state.status === "unreachable") dispatch({ type: "RESTORE_STARTED" })
      if (state.status !== "restoring") return
      await flight.run()
    },

    /** Gia hạn dùng chung cho interceptor (sau 401) và gia hạn chủ động. */
    recover: (): Promise<RecoverResult> => flight.run(),

    /** Đăng nhập: phản hồi sai định dạng → ApiError UNEXPECTED_RESPONSE, không đổi trạng thái. */
    async login(body: LoginBody): Promise<void> {
      const raw = await authApi.login(body)
      const session = toSession(raw, clock())
      if (!session) throw unexpectedResponse()
      dispatch({ type: "SIGNED_IN", session })
    },

    signIn(session: Session) {
      dispatch({ type: "SIGNED_IN", session })
    },

    /**
     * Đăng xuất (FR-022): gọi máy chủ thu hồi phiên; thành công hay lỗi đều kết thúc phiên phía trang và báo các
     * tab khác. Việc chuyển sang trang đăng nhập do RequireAuth làm theo trạng thái. Đang gia hạn (vd. chính cú
     * bấm "Đăng xuất" kích hoạt) thì chờ xong đã: chạy chồng, `/refresh` có thể nhận 401 và đổi lý do kết thúc.
     */
    async logout(): Promise<void> {
      if (flight.isRunning()) await flight.run()
      if (state.status !== "signed-in") return
      cancelProactive()
      try {
        await authApi.logout()
      } catch {
        // Mất mạng / máy chủ lỗi: vẫn xoá phía trang, không giữ trạng thái nửa đăng nhập.
      }
      dispatch({ type: "SESSION_ENDED", reason: "logged-out" })
      channel?.post({ type: "logout" })
    },

    /** Kết thúc phiên phía trang (không gọi máy chủ). */
    endLocally(reason: SignedOutReason) {
      dispatch({ type: "SESSION_ENDED", reason })
    },
  }
}

export type AuthSession = ReturnType<typeof createAuthSession>
