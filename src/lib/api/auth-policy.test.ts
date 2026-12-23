import { describe, expect, it } from "vitest"

import { decideOnUnauthorized, isAuthCookieEndpoint } from "./auth-policy"

describe("isAuthCookieEndpoint", () => {
  it.each(["/admin/auth/login", "/admin/auth/refresh", "/admin/auth/logout"])(
    "%s → true",
    (url) => {
      expect(isAuthCookieEndpoint(url)).toBe(true)
    }
  )

  it.each([
    "/admin/auth/login?x=1",
    "/admin/auth/refresh/",
    "admin/auth/logout",
    "/admin/auth/login#a",
  ])("biến thể %s → vẫn true", (url) => {
    expect(isAuthCookieEndpoint(url)).toBe(true)
  })

  it.each([
    "/admin/auth/me",
    "/admin/auth/password",
    "/admin/categories",
    "/admin/auth/refreshx",
    "/admin/auth",
    "",
    undefined,
  ])("%j → false", (url) => {
    expect(isAuthCookieEndpoint(url)).toBe(false)
  })
})

describe("decideOnUnauthorized", () => {
  const base = {
    status: 401,
    code: "AUTH_TOKEN_EXPIRED" as string | null,
    url: "/admin/categories",
    alreadyRetried: false,
  }

  it.each(["AUTH_TOKEN_EXPIRED", "AUTH_REQUIRED"])(
    "401 %s → gia hạn rồi gửi lại",
    (code) => {
      expect(decideOnUnauthorized({ ...base, code })).toBe("refresh-and-retry")
    }
  )

  it.each([
    ["401 AUTH_INVALID_CREDENTIALS", { code: "AUTH_INVALID_CREDENTIALS" }],
    ["401 AUTH_SESSION_EXPIRED", { code: "AUTH_SESSION_EXPIRED" }],
    ["401 code null", { code: null }],
    ["403 AUTH_FORBIDDEN", { status: 403, code: "AUTH_FORBIDDEN" }],
    ["409", { status: 409, code: "AUTH_REFRESH_RETRY" }],
    ["500", { status: 500, code: "INTERNAL_ERROR" }],
    ["status undefined", { status: undefined }],
    ["URL refresh", { url: "/admin/auth/refresh" }],
    ["URL login", { url: "/admin/auth/login" }],
    ["URL logout", { url: "/admin/auth/logout?x=1" }],
    ["đã gửi lại một lần", { alreadyRetried: true }],
  ])("%s → pass", (_name, overrides) => {
    expect(decideOnUnauthorized({ ...base, ...overrides })).toBe("pass")
  })
})
