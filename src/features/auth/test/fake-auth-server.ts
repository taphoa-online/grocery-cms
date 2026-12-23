import { http, HttpResponse } from "msw"

import { problem } from "@/features/categories/test/render-page"
import { API, server } from "@/test/msw-server"

import type { AdminAccount } from "../lib/types"
import { makeAccount } from "./auth-fixtures"

export const AUTH_URL = `${API}/admin/auth`

type Body = Record<string, unknown>

export type FakeAuthOptions = {
  account?: AdminAccount
  password?: string
  /** Đang có phiên (cookie thẻ làm mới hợp lệ) ngay từ đầu. */
  signedIn?: boolean
  expiresIn?: number
  /** Trả Response để giả lỗi; không trả thì làm thật. `n` = số lần gọi (từ 1). */
  onLogin?: (body: Body, n: number) => Response | undefined
  onRefresh?: (n: number) => Response | undefined
  onLogout?: () => Response | undefined
  onMe?: (n: number) => Response | undefined
  onPassword?: (body: Body, n: number) => Response | undefined
  /** Giữ `/refresh` tới khi promise xong — test tự quyết lúc máy chủ trả lời. */
  holdRefresh?: () => Promise<void>
  /** Như `holdRefresh`, cho đăng nhập / đăng xuất / đổi mật khẩu. */
  holdLogin?: () => Promise<void>
  holdLogout?: () => Promise<void>
  holdPassword?: () => Promise<void>
}

/** 429 tạm khoá; `retryAfter` bỏ trống → không có header. `detail` cố ý ghi giờ khác để bắt lỗi đọc câu chữ. */
export function lockedResponse(retryAfter?: string) {
  return HttpResponse.json(
    {
      code: "AUTH_LOGIN_LOCKED",
      detail: "Try again at 23:59",
      errors: [],
      traceId: "trace-lock",
    },
    {
      status: 429,
      headers: {
        "content-type": "application/problem+json",
        ...(retryAfter === undefined ? {} : { "Retry-After": retryAfter }),
      },
    }
  )
}

/**
 * Máy chủ đăng nhập giả có trạng thái, làm như backend 003: thẻ truy cập `token-N` tăng dần; `/refresh` có
 * phiên → thẻ mới (thẻ cũ hết hiệu lực), không phiên → 401 `AUTH_REQUIRED`; `/me` và `/password` kiểm thẻ
 * (sai/cũ → 401 `AUTH_TOKEN_EXPIRED`). `expireTokens()` giả thẻ hết hạn mà phiên vẫn còn.
 */
export function fakeAuthServer(options: FakeAuthOptions = {}) {
  const state = {
    account: options.account ?? makeAccount(),
    password: options.password ?? "matkhau-dung",
    hasSession: options.signedIn ?? false,
    // Đang có phiên từ đầu: thẻ "token-1" (= makeSession()) còn hiệu lực.
    validToken: options.signedIn ? "token-1" : (null as string | null),
    seq: options.signedIn ? 1 : 0,
    logins: [] as Body[],
    refreshes: 0,
    logouts: 0,
    mes: 0,
    passwords: [] as Body[],
  }

  function issue() {
    state.seq += 1
    state.validToken = `token-${state.seq}`
    state.hasSession = true
    return HttpResponse.json({
      accessToken: state.validToken,
      tokenType: "Bearer",
      expiresIn: options.expiresIn ?? 300,
      account: state.account,
    })
  }

  function authorized(request: Request) {
    const header = request.headers.get("authorization")
    return state.validToken !== null && header === `Bearer ${state.validToken}`
  }

  server.use(
    http.post(`${AUTH_URL}/login`, async ({ request }) => {
      const body = (await request.json()) as Body
      state.logins.push(body)
      if (options.holdLogin) await options.holdLogin()
      const failure = options.onLogin?.(body, state.logins.length)
      if (failure) return failure
      if (
        typeof body.email === "string" &&
        body.email.trim().toLowerCase() === state.account.email &&
        body.password === state.password
      )
        return issue()
      return problem(401, "AUTH_INVALID_CREDENTIALS", "trace-login")
    }),
    http.post(`${AUTH_URL}/refresh`, async () => {
      state.refreshes += 1
      const n = state.refreshes
      if (options.holdRefresh) await options.holdRefresh()
      const failure = options.onRefresh?.(n)
      if (failure) return failure
      return state.hasSession
        ? issue()
        : problem(401, "AUTH_REQUIRED", "trace-refresh")
    }),
    http.post(`${AUTH_URL}/logout`, async () => {
      state.logouts += 1
      if (options.holdLogout) await options.holdLogout()
      const failure = options.onLogout?.()
      state.hasSession = false
      state.validToken = null
      return failure ?? new HttpResponse(null, { status: 204 })
    }),
    http.get(`${AUTH_URL}/me`, ({ request }) => {
      state.mes += 1
      if (!authorized(request))
        return problem(401, "AUTH_TOKEN_EXPIRED", "trace-me")
      const failure = options.onMe?.(state.mes)
      if (failure) return failure
      return HttpResponse.json(state.account)
    }),
    http.put(`${AUTH_URL}/password`, async ({ request }) => {
      if (!authorized(request))
        return problem(401, "AUTH_TOKEN_EXPIRED", "trace-password")
      const body = (await request.json()) as Body
      state.passwords.push(body)
      if (options.holdPassword) await options.holdPassword()
      const failure = options.onPassword?.(body, state.passwords.length)
      if (failure) return failure
      if (body.currentPassword !== state.password)
        return problem(422, "AUTH_CURRENT_PASSWORD_INCORRECT", "trace-pw")
      if (body.newPassword === state.password)
        return problem(422, "AUTH_PASSWORD_UNCHANGED", "trace-pw")
      state.password = body.newPassword as string
      return new HttpResponse(null, { status: 204 })
    })
  )

  return {
    state,
    /** Thẻ truy cập hiện tại hết hạn (phiên vẫn còn): request kèm thẻ cũ nhận 401 AUTH_TOKEN_EXPIRED. */
    expireTokens() {
      state.validToken = null
    },
    /** Phiên hết hạn ở máy chủ: `/refresh` tiếp theo trả 401 AUTH_SESSION_EXPIRED. */
    expireSession() {
      state.validToken = null
      state.hasSession = false
      options.onRefresh = () =>
        problem(401, "AUTH_SESSION_EXPIRED", "trace-expired")
    },
    authorized,
  }
}
