import { describe, expect, it } from "vitest"

import { parseAuthChannelMessage } from "./channel-message"

describe("parseAuthChannelMessage", () => {
  it("{ type: logout } → logout", () => {
    expect(parseAuthChannelMessage({ type: "logout" })).toEqual({
      type: "logout",
    })
  })

  it("có thêm trường lạ vẫn nhận, chỉ trả type", () => {
    expect(parseAuthChannelMessage({ type: "logout", at: 1 })).toEqual({
      type: "logout",
    })
  })

  it.each([
    { type: "login" },
    { type: "LOGOUT" },
    {},
    null,
    undefined,
    "logout",
    42,
    [{ type: "logout" }],
  ])("%j → null", (data) => {
    expect(parseAuthChannelMessage(data)).toBeNull()
  })
})
