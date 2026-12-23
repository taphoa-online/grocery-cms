import { describe, expect, it } from "vitest"

import { isAuthCookieEndpoint } from "./auth-policy"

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
