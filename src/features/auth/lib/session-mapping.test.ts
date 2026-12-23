import { describe, expect, it } from "vitest"

import { accountLabel, toAdminAccount, toSession } from "./session-mapping"

const account = {
  email: "an@taphoa.vn",
  displayName: "Nguyễn An",
  role: "ADMIN",
}
const body = {
  accessToken: "token-1",
  tokenType: "Bearer",
  expiresIn: 300,
  account,
}

describe("toSession", () => {
  it("đủ trường → phiên có expiresAt và lifetimeMs", () => {
    expect(toSession(body, 1_000)).toEqual({
      accessToken: "token-1",
      account,
      expiresAt: 301_000,
      lifetimeMs: 300_000,
    })
  })

  it("thẻ 30 giây → lifetimeMs 30000", () => {
    expect(toSession({ ...body, expiresIn: 30 }, 0)).toMatchObject({
      expiresAt: 30_000,
      lifetimeMs: 30_000,
    })
  })

  it("displayName null hoặc thiếu → chuỗi rỗng", () => {
    expect(
      toSession({ ...body, account: { ...account, displayName: null } }, 0)
        ?.account.displayName
    ).toBe("")
    expect(
      toSession({ ...body, account: { email: "a@b.vn", role: "ADMIN" } }, 0)
        ?.account.displayName
    ).toBe("")
  })

  it("role lạ giữ nguyên; thiếu role → chuỗi rỗng", () => {
    expect(
      toSession({ ...body, account: { ...account, role: "EDITOR" } }, 0)
        ?.account.role
    ).toBe("EDITOR")
    expect(
      toSession({ ...body, account: { email: "a@b.vn" } }, 0)?.account.role
    ).toBe("")
  })

  it.each([
    ["thiếu accessToken", { ...body, accessToken: undefined }],
    ["accessToken rỗng", { ...body, accessToken: "" }],
    ["expiresIn 0", { ...body, expiresIn: 0 }],
    ["expiresIn âm", { ...body, expiresIn: -5 }],
    ["expiresIn là chuỗi", { ...body, expiresIn: "300" }],
    ["expiresIn NaN", { ...body, expiresIn: Number.NaN }],
    ["expiresIn vô hạn", { ...body, expiresIn: Number.POSITIVE_INFINITY }],
    ["thiếu expiresIn", { ...body, expiresIn: undefined }],
    ["thiếu account", { ...body, account: undefined }],
    ["account không có email", { ...body, account: { displayName: "A" } }],
    ["email rỗng", { ...body, account: { ...account, email: "" } }],
    ["body null", null],
    ["body là chuỗi", "token"],
    ["body là mảng", [body]],
  ])("%s → null", (_name, input) => {
    expect(toSession(input, 0)).toBeNull()
  })
})

describe("toAdminAccount", () => {
  it("đọc đủ trường", () => {
    expect(toAdminAccount(account)).toEqual(account)
  })

  it.each([null, undefined, "a@b.vn", {}, { email: 1 }])(
    "%j → null",
    (input) => {
      expect(toAdminAccount(input)).toBeNull()
    }
  )
})

describe("accountLabel", () => {
  it("có tên → tên đã cắt khoảng trắng", () => {
    expect(accountLabel({ ...account, displayName: "  Nguyễn An " })).toBe(
      "Nguyễn An"
    )
  })

  it.each(["", "   "])("tên %j → email", (displayName) => {
    expect(accountLabel({ ...account, displayName })).toBe("an@taphoa.vn")
  })

  it.each([null, undefined])("%s → chuỗi rỗng", (input) => {
    expect(accountLabel(input)).toBe("")
  })
})
