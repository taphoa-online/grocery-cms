import { describe, expect, it } from "vitest"

import { buildLoginRedirect, sanitizeReturnTo } from "./return-to"

const opts = { loginPath: "/login", fallback: "/" }

describe("sanitizeReturnTo", () => {
  it.each(["/categories", "/categories?x=1#a", "/account/password"])(
    "%s → giữ nguyên",
    (raw) => {
      expect(sanitizeReturnTo(raw, opts)).toBe(raw)
    }
  )

  it.each([
    null,
    undefined,
    "",
    "//evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "https://evil.com",
    "http:/evil.com",
    "javascript:alert(1)",
    "categories",
    "/login",
    "/login?returnTo=/x",
    "/login/",
    "/categories\nSet-Cookie: x",
    "/cate\tgories",
  ])("%j → fallback", (raw) => {
    expect(sanitizeReturnTo(raw, opts)).toBe("/")
  })

  it("/loginx không phải trang đăng nhập → giữ", () => {
    expect(sanitizeReturnTo("/loginx", opts)).toBe("/loginx")
  })
})

describe("buildLoginRedirect", () => {
  const base = { loginPath: "/login", homePath: "/" }
  const at = (pathname: string, search = "", hash = "") => ({
    pathname,
    search,
    hash,
  })

  it.each(["session-expired", "none"] as const)(
    "lý do %s → kèm returnTo đã mã hoá",
    (reason) => {
      expect(
        buildLoginRedirect(at("/categories", "?x=1"), { ...base, reason })
      ).toBe("/login?returnTo=%2Fcategories%3Fx%3D1")
    }
  )

  it("giữ cả hash", () => {
    expect(
      buildLoginRedirect(at("/categories", "", "#a"), {
        ...base,
        reason: "none",
      })
    ).toBe("/login?returnTo=%2Fcategories%23a")
  })

  it("vừa đăng xuất → không returnTo (Q10)", () => {
    expect(
      buildLoginRedirect(at("/categories"), { ...base, reason: "logged-out" })
    ).toBe("/login")
  })

  it("đang ở trang chủ → không returnTo", () => {
    expect(buildLoginRedirect(at("/"), { ...base, reason: "none" })).toBe(
      "/login"
    )
  })

  it("đang ở trang đăng nhập → không lồng", () => {
    expect(
      buildLoginRedirect(at("/login", "?returnTo=%2Fx"), {
        ...base,
        reason: "session-expired",
      })
    ).toBe("/login")
  })
})
