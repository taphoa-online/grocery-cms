import { describe, expect, it } from "vitest"

import { buildLoginBody, normalizeEmail, validateLoginForm } from "./login-form"

const local = (n: number) => "a".repeat(n)

describe("normalizeEmail", () => {
  it("cắt khoảng trắng hai đầu, giữ hoa thường", () => {
    expect(normalizeEmail("  An@TapHoa.vn  ")).toBe("An@TapHoa.vn")
  })

  it("cắt cả tab và khoảng trắng không ngắt", () => {
    expect(normalizeEmail("\t\u00a0a@b.vn\u00a0\n")).toBe("a@b.vn")
  })

  it.each([null, undefined, ""])("%j → chuỗi rỗng", (raw) => {
    expect(normalizeEmail(raw)).toBe("")
  })
})

describe("validateLoginForm", () => {
  const ok = { email: "a@b", password: "x" }

  it("hợp lệ → không lỗi", () => {
    expect(validateLoginForm(ok)).toEqual({})
  })

  it.each(["", "   "])("email %j → required", (email) => {
    expect(validateLoginForm({ ...ok, email })).toEqual({ email: "required" })
  })

  it.each(["a b@c.vn", "a@", "@b", "ab", "a@b c"])(
    "email %j → invalidEmail",
    (email) => {
      expect(validateLoginForm({ ...ok, email })).toEqual({
        email: "invalidEmail",
      })
    }
  )

  it("email 254 ký tự đạt, 255 → tooLong (đếm sau khi cắt)", () => {
    const at254 = `${local(250)}@b.v`
    expect(at254).toHaveLength(254)
    expect(validateLoginForm({ ...ok, email: `  ${at254}  ` })).toEqual({})
    expect(validateLoginForm({ ...ok, email: `a${at254}` })).toEqual({
      email: "tooLong",
    })
  })

  it("mật khẩu rỗng → required; chỉ khoảng trắng vẫn đạt", () => {
    expect(validateLoginForm({ ...ok, password: "" })).toEqual({
      password: "required",
    })
    expect(validateLoginForm({ ...ok, password: " " })).toEqual({})
  })

  it("mật khẩu 128 đạt, 129 → tooLong; emoji tính 2", () => {
    expect(validateLoginForm({ ...ok, password: local(128) })).toEqual({})
    expect(validateLoginForm({ ...ok, password: local(129) })).toEqual({
      password: "tooLong",
    })
    expect(validateLoginForm({ ...ok, password: `${local(127)}😀` })).toEqual({
      password: "tooLong",
    })
  })

  it("lỗi cả hai ô", () => {
    expect(validateLoginForm({ email: "", password: "" })).toEqual({
      email: "required",
      password: "required",
    })
  })
})

describe("buildLoginBody", () => {
  it("email đã cắt, mật khẩu nguyên văn", () => {
    expect(
      buildLoginBody({ email: "  a@b.vn ", password: "  mật khẩu  " })
    ).toEqual({ email: "a@b.vn", password: "  mật khẩu  " })
  })
})
