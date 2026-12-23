import { describe, expect, it } from "vitest"

import { makeRoot } from "@/features/categories/test/category-fixtures"

import {
  buildCategoryIndex,
  categoryOptions,
  pageRange,
  productVisibility,
} from "./product-display"

const tree = [
  makeRoot({ id: 1, name: "Đồ uống" }, [
    { id: 11, name: "Bia", visible: false },
    { id: 12, name: "Sữa" },
  ]),
  makeRoot({ id: 2, name: "Gia vị", visible: false }, [
    { id: 21, name: "Nước mắm" },
    { id: 22, name: "Muối", visible: false },
  ]),
]

describe("buildCategoryIndex / productVisibility", () => {
  const index = buildCategoryIndex(tree)

  it.each([
    [{ visible: true, categoryId: 1 }, "visible", null],
    [{ visible: true, categoryId: 12 }, "visible", null],
    [{ visible: true, categoryId: 11 }, "hidden-by-category", "Bia"],
    [{ visible: true, categoryId: 2 }, "hidden-by-category", "Gia vị"],
    [{ visible: true, categoryId: 21 }, "hidden-by-category", "Gia vị"],
    // Cả hai cùng ẩn: nêu danh mục cha, vì chỉ hiện con thì khách vẫn chưa thấy.
    [{ visible: true, categoryId: 22 }, "hidden-by-category", "Gia vị"],
    // Tự ẩn thì không cần nói tới danh mục.
    [{ visible: false, categoryId: 11 }, "hidden", null],
    [{ visible: false, categoryId: 1 }, "hidden", null],
    // Danh mục không có trong cây
    [{ visible: true, categoryId: 999 }, "visible", null],
  ])("%j → %s", (product, status, hiddenBy) => {
    expect(productVisibility(product, index)).toEqual({ status, hiddenBy })
  })

  it("chưa có cây → theo chính sản phẩm", () => {
    expect(productVisibility({ visible: true, categoryId: 11 }, null)).toEqual({
      status: "visible",
      hiddenBy: null,
    })
  })

  it("cây rỗng", () => {
    expect(buildCategoryIndex([]).size).toBe(0)
  })
})

describe("categoryOptions", () => {
  it("đúng thứ tự cây, con thụt cấp, con của gốc ẩn cũng ghi là ẩn", () => {
    expect(categoryOptions(tree)).toEqual([
      { id: 1, name: "Đồ uống", depth: 0, hidden: false },
      { id: 11, name: "Bia", depth: 1, hidden: true },
      { id: 12, name: "Sữa", depth: 1, hidden: false },
      { id: 2, name: "Gia vị", depth: 0, hidden: true },
      { id: 21, name: "Nước mắm", depth: 1, hidden: true },
      { id: 22, name: "Muối", depth: 1, hidden: true },
    ])
    expect(categoryOptions([])).toEqual([])
  })
})

describe("pageRange", () => {
  it.each([
    [1, 20, 20, { from: 1, to: 20 }],
    [3, 20, 17, { from: 41, to: 57 }],
    [1, 20, 0, { from: 0, to: 0 }],
  ])("trang %i cỡ %i có %i dòng", (page, size, count, expected) => {
    expect(pageRange(page, size, count)).toEqual(expected)
  })
})
