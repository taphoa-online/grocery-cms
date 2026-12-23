import { describe, expect, it } from "vitest"

import { resolveAssetUrl } from "./asset-url"

describe("resolveAssetUrl", () => {
  it("gốc API tương đối → giữ nguyên", () => {
    expect(resolveAssetUrl("/api/images/a.jpg", "/api")).toBe(
      "/api/images/a.jpg"
    )
  })

  it("gốc API là URL đầy đủ → ghép với máy chủ đó", () => {
    expect(
      resolveAssetUrl("/api/images/a.jpg", "https://api.shop.vn/api")
    ).toBe("https://api.shop.vn/api/images/a.jpg")
  })

  it.each([
    ["//evil.com/a.jpg"],
    ["/\\evil.com/a.jpg"],
    ["/\t/evil.com/a.jpg"],
    ["https://evil.com/a.jpg"],
    ["javascript:alert(1)"],
    ["a.jpg"],
    [""],
    [null],
    [undefined],
  ])("%j → null", (url) => {
    expect(resolveAssetUrl(url, "/api")).toBeNull()
    expect(resolveAssetUrl(url, "https://api.shop.vn/api")).toBeNull()
  })
})
