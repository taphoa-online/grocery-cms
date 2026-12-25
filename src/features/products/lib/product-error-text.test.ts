import { describe, expect, it } from "vitest"

import { t } from "@/locales"

import { productErrorText } from "./product-error-text"

const texts = t.products.errors

describe("productErrorText", () => {
  it("inUse: đang hiện → gợi ý ẩn; đang ẩn → nói rõ khách không thấy", () => {
    expect(productErrorText("inUse", { visible: true })).toBe(texts.inUse)
    expect(productErrorText("inUse", { visible: false })).toBe(
      texts.inUseHidden
    )
    expect(texts.inUse).not.toBe(texts.inUseHidden)
  })

  it.each([true, false])("khoá khác không phụ thuộc visible=%s", (visible) => {
    expect(productErrorText("server", { visible })).toBe(texts.server)
    expect(productErrorText("notFound", { visible })).toBe(texts.notFound)
  })
})
