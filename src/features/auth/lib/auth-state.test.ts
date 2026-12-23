import { describe, expect, it } from "vitest"

import {
  authReducer,
  loginNotice,
  type AuthEvent,
  type AuthState,
} from "./auth-state"
import type { Session } from "./types"

const session = (token = "t1", displayName = "An"): Session => ({
  accessToken: token,
  account: { email: "an@taphoa.vn", displayName, role: "ADMIN" },
  expiresAt: 300_000,
  lifetimeMs: 300_000,
})

const restoring: AuthState = { status: "restoring" }
const signedIn: AuthState = { status: "signed-in", session: session() }
const signedOut: AuthState = { status: "signed-out", reason: "none" }
const unreachable: AuthState = { status: "unreachable", traceId: "tr-1" }

const SIGNED_IN: AuthEvent = { type: "SIGNED_IN", session: session("t2") }
const REFRESHED: AuthEvent = {
  type: "TOKEN_REFRESHED",
  session: session("t3", "An mới"),
}
const ENDED: AuthEvent = { type: "SESSION_ENDED", reason: "session-expired" }
const FAILED: AuthEvent = { type: "RESTORE_FAILED", traceId: "tr-2" }
const STARTED: AuthEvent = { type: "RESTORE_STARTED" }

describe("authReducer", () => {
  describe("từ restoring", () => {
    it("SIGNED_IN / TOKEN_REFRESHED → signed-in", () => {
      expect(authReducer(restoring, SIGNED_IN)).toEqual({
        status: "signed-in",
        session: session("t2"),
      })
      expect(authReducer(restoring, REFRESHED)).toEqual({
        status: "signed-in",
        session: session("t3", "An mới"),
      })
    })

    it("SESSION_ENDED → signed-out kèm lý do", () => {
      expect(authReducer(restoring, ENDED)).toEqual({
        status: "signed-out",
        reason: "session-expired",
      })
    })

    it("RESTORE_FAILED → unreachable", () => {
      expect(authReducer(restoring, FAILED)).toEqual({
        status: "unreachable",
        traceId: "tr-2",
      })
    })

    it("RESTORE_STARTED → giữ nguyên object", () => {
      expect(authReducer(restoring, STARTED)).toBe(restoring)
    })
  })

  describe("từ signed-in", () => {
    it("SIGNED_IN → phiên mới", () => {
      expect(authReducer(signedIn, SIGNED_IN)).toEqual({
        status: "signed-in",
        session: session("t2"),
      })
    })

    it("TOKEN_REFRESHED → thẻ mới, tên cập nhật", () => {
      expect(authReducer(signedIn, REFRESHED)).toEqual({
        status: "signed-in",
        session: session("t3", "An mới"),
      })
    })

    it("SESSION_ENDED → signed-out", () => {
      expect(authReducer(signedIn, ENDED)).toEqual({
        status: "signed-out",
        reason: "session-expired",
      })
    })

    it.each([FAILED, STARTED])("%o → giữ nguyên object", (event) => {
      expect(authReducer(signedIn, event)).toBe(signedIn)
    })
  })

  describe("từ signed-out", () => {
    it("SIGNED_IN → signed-in", () => {
      expect(authReducer(signedOut, SIGNED_IN)).toEqual({
        status: "signed-in",
        session: session("t2"),
      })
    })

    it("TOKEN_REFRESHED về muộn → không làm sống lại phiên", () => {
      expect(authReducer(signedOut, REFRESHED)).toBe(signedOut)
    })

    it("SESSION_ENDED lần hai → giữ lý do đầu tiên", () => {
      const loggedOut: AuthState = {
        status: "signed-out",
        reason: "logged-out",
      }
      expect(authReducer(loggedOut, ENDED)).toBe(loggedOut)
    })

    it.each([FAILED, STARTED])("%o → giữ nguyên object", (event) => {
      expect(authReducer(signedOut, event)).toBe(signedOut)
    })
  })

  describe("từ unreachable", () => {
    it("SIGNED_IN / TOKEN_REFRESHED → signed-in", () => {
      expect(authReducer(unreachable, SIGNED_IN).status).toBe("signed-in")
      expect(authReducer(unreachable, REFRESHED).status).toBe("signed-in")
    })

    it("SESSION_ENDED → signed-out", () => {
      expect(authReducer(unreachable, ENDED)).toEqual({
        status: "signed-out",
        reason: "session-expired",
      })
    })

    it("RESTORE_FAILED → traceId mới; cùng traceId → giữ object", () => {
      expect(authReducer(unreachable, FAILED)).toEqual({
        status: "unreachable",
        traceId: "tr-2",
      })
      expect(
        authReducer(unreachable, { type: "RESTORE_FAILED", traceId: "tr-1" })
      ).toBe(unreachable)
    })

    it("RESTORE_STARTED → restoring", () => {
      expect(authReducer(unreachable, STARTED)).toEqual({ status: "restoring" })
    })
  })
})

describe("loginNotice", () => {
  it.each([
    [{ notice: "session-expired" }, "session-expired"],
    [{ notice: "logged-out" }, "logged-out"],
    [{ notice: "none" }, null],
    [{ notice: "khác" }, null],
    [{}, null],
    [null, null],
    [undefined, null],
    ["session-expired", null],
    [42, null],
  ])("%j → %s", (state, expected) => {
    expect(loginNotice(state)).toBe(expected)
  })
})
