import { describe, expect, it } from "vitest"

import { makeCategory, makeRoot } from "../test/category-fixtures"
import {
  effectiveVisibility,
  findCategory,
  flattenCategoryTree,
  summarizeTree,
} from "./category-tree"

const drinks = makeRoot({ id: 1, name: "Đồ uống" }, [
  { id: 11, name: "Nước ngọt" },
  { id: 12, name: "Bia", visible: false },
  { id: 13, name: "Sữa" },
])
const spices = makeRoot({ id: 2, name: "Gia vị" })
const hiddenRoot = makeRoot({ id: 3, name: "Bánh kẹo", visible: false }, [
  { id: 31, name: "Kẹo" },
  { id: 32, name: "Bánh", visible: false },
])
const tree = [drinks, spices, hiddenRoot]

describe("effectiveVisibility", () => {
  it.each([
    ["gốc hiện", makeCategory({ id: 1 }), null, "visible"],
    ["gốc ẩn", makeCategory({ id: 1, visible: false }), null, "hidden"],
    [
      "con hiện, cha hiện",
      makeCategory({ id: 2 }),
      makeCategory({ id: 1 }),
      "visible",
    ],
    [
      "con hiện, cha ẩn",
      makeCategory({ id: 2 }),
      makeCategory({ id: 1, visible: false }),
      "hidden-by-parent",
    ],
    [
      "con ẩn, cha ẩn → hidden (lý do chính là tự ẩn)",
      makeCategory({ id: 2, visible: false }),
      makeCategory({ id: 1, visible: false }),
      "hidden",
    ],
    [
      "con ẩn, cha hiện",
      makeCategory({ id: 2, visible: false }),
      makeCategory({ id: 1 }),
      "hidden",
    ],
  ] as const)("%s", (_label, category, parent, expected) => {
    expect(effectiveVisibility(category, parent)).toBe(expected)
  })
})

describe("flattenCategoryTree", () => {
  it("cây rỗng → []", () => {
    expect(flattenCategoryTree([], new Set())).toEqual([])
  })

  it("mặc định mở hết, đúng thứ tự gốc rồi con", () => {
    const rows = flattenCategoryTree(tree, new Set())
    expect(rows.map((r) => r.category.id)).toEqual([
      1, 11, 12, 13, 2, 3, 31, 32,
    ])
  })

  it("dòng gốc: depth 0, childCount, expanded, isFirst/isLast trong cấp gốc", () => {
    const rows = flattenCategoryTree(tree, new Set())
    const roots = rows.filter((r) => r.depth === 0)
    expect(
      roots.map((r) => ({
        id: r.category.id,
        index: r.index,
        isFirst: r.isFirst,
        isLast: r.isLast,
        childCount: r.childCount,
        expanded: r.expanded,
        parent: r.parent,
        levelParentId: r.levelParentId,
      }))
    ).toEqual([
      {
        id: 1,
        index: 0,
        isFirst: true,
        isLast: false,
        childCount: 3,
        expanded: true,
        parent: null,
        levelParentId: null,
      },
      {
        id: 2,
        index: 1,
        isFirst: false,
        isLast: false,
        childCount: 0,
        expanded: true,
        parent: null,
        levelParentId: null,
      },
      {
        id: 3,
        index: 2,
        isFirst: false,
        isLast: true,
        childCount: 2,
        expanded: true,
        parent: null,
        levelParentId: null,
      },
    ])
  })

  it("dòng con: depth 1, cha, cấp, isFirst/isLast trong cấp con", () => {
    const children = flattenCategoryTree(tree, new Set()).filter(
      (r) => r.parent?.id === 1
    )
    expect(
      children.map((r) => [r.index, r.isFirst, r.isLast, r.levelParentId])
    ).toEqual([
      [0, true, false, 1],
      [1, false, false, 1],
      [2, false, true, 1],
    ])
    expect(children.every((r) => r.depth === 1 && r.childCount === 0)).toBe(
      true
    )
  })

  it("gốc thu gọn không ra dòng con, gốc khác vẫn mở", () => {
    const rows = flattenCategoryTree(tree, new Set([1]))
    expect(rows.map((r) => r.category.id)).toEqual([1, 2, 3, 31, 32])
    expect(rows[0]).toMatchObject({ expanded: false, childCount: 3 })
  })

  it("id lạ trong collapsed không ảnh hưởng", () => {
    expect(flattenCategoryTree(tree, new Set([999]))).toHaveLength(8)
  })

  it("gắn trạng thái hiển thị theo cha", () => {
    const rows = flattenCategoryTree(tree, new Set())
    const byId = new Map(rows.map((r) => [r.category.id, r.visibility]))
    expect(byId.get(12)).toBe("hidden")
    expect(byId.get(3)).toBe("hidden")
    expect(byId.get(31)).toBe("hidden-by-parent")
    expect(byId.get(32)).toBe("hidden")
    expect(byId.get(11)).toBe("visible")
  })

  it("gốc duy nhất là vừa đầu vừa cuối", () => {
    const [row] = flattenCategoryTree([spices], new Set())
    expect(row).toMatchObject({ isFirst: true, isLast: true })
  })
})

describe("findCategory", () => {
  it("tìm thấy gốc → parent null", () => {
    expect(findCategory(tree, 2)).toEqual({ category: spices, parent: null })
  })

  it("tìm thấy con → kèm cha", () => {
    const found = findCategory(tree, 31)
    expect(found?.category.name).toBe("Kẹo")
    expect(found?.parent).toBe(hiddenRoot)
  })

  it("không có → null; cây rỗng → null", () => {
    expect(findCategory(tree, 999)).toBeNull()
    expect(findCategory([], 1)).toBeNull()
  })
})

describe("summarizeTree", () => {
  it("rỗng → 0/0/chưa đủ", () => {
    expect(summarizeTree([])).toEqual({
      total: 0,
      hidden: 0,
      atTotalLimit: false,
    })
  })

  it("đếm cả con; ẩn theo trạng thái của chính nó (không tính ẩn theo cha)", () => {
    // Bia, Bánh kẹo, Bánh tự ẩn; Kẹo chỉ ẩn theo cha → không đếm
    expect(summarizeTree(tree)).toEqual({
      total: 8,
      hidden: 3,
      atTotalLimit: false,
    })
  })

  it("giới hạn: 499 chưa đủ, 500 đủ", () => {
    const roots = (n: number) =>
      Array.from({ length: n }, (_, i) => makeCategory({ id: i + 1 }))
    expect(summarizeTree(roots(499)).atTotalLimit).toBe(false)
    expect(summarizeTree(roots(500)).atTotalLimit).toBe(true)
  })

  it("truyền giới hạn khác", () => {
    expect(summarizeTree(tree, 8).atTotalLimit).toBe(true)
    expect(summarizeTree(tree, 9).atTotalLimit).toBe(false)
  })
})
