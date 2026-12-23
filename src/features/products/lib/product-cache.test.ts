import { describe, expect, it } from "vitest"

import { makeImage, makeProduct } from "../test/product-fixtures"
import { mergeProduct } from "./product-cache"

const cached = makeProduct({
  id: 1,
  name: "Cũ",
  version: 2,
  stock: { quantity: 80, version: 5 },
  images: [makeImage(1), makeImage(2)],
})

describe("mergeProduct", () => {
  it("chưa có bản nào, hoặc khác sản phẩm → lấy phản hồi", () => {
    const incoming = makeProduct({ id: 1 })
    expect(mergeProduct(undefined, incoming)).toBe(incoming)
    expect(mergeProduct(makeProduct({ id: 2 }), incoming)).toBe(incoming)
  })

  it("lưu thông tin: lấy thông tin mới, giữ tồn mới hơn và ảnh vừa thêm", () => {
    const merged = mergeProduct(
      cached,
      makeProduct({
        id: 1,
        name: "Mới",
        version: 3,
        stock: { quantity: 50, version: 4 },
        images: [makeImage(1)],
      })
    )
    expect(merged).toMatchObject({ name: "Mới", version: 3 })
    expect(merged.stock).toEqual(cached.stock)
    expect(merged.images).toEqual(cached.images)
  })

  it("lưu tồn: lấy tồn mới; phản hồi mang thông tin cũ thì không lùi", () => {
    const merged = mergeProduct(
      cached,
      makeProduct({
        id: 1,
        name: "Cũ hơn",
        version: 1,
        stock: { quantity: 45, version: 6 },
      })
    )
    expect(merged.name).toBe("Cũ")
    expect(merged.stock.quantity).toBe(45)
  })
})
