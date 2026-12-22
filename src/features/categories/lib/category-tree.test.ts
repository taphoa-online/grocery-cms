import { describe, expect, it } from "vitest"

import { makeCategory, makeRoot } from "../test/category-fixtures"
import {
  applyLevelOrder,
  effectiveVisibility,
  findCategory,
  flattenCategoryTree,
  groupByRoot,
  levelIds,
  moveWithinLevel,
  planLevelMove,
  planStepMove,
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

describe("levelIds", () => {
  it("null → các gốc theo thứ tự", () => {
    expect(levelIds(tree, null)).toEqual([1, 2, 3])
  })

  it("id gốc → các con; gốc rỗng → []", () => {
    expect(levelIds(tree, 1)).toEqual([11, 12, 13])
    expect(levelIds(tree, 2)).toEqual([])
  })

  it("id không tồn tại hoặc id của danh mục con → null", () => {
    expect(levelIds(tree, 999)).toBeNull()
    expect(levelIds(tree, 11)).toBeNull()
  })

  it("cây rỗng", () => {
    expect(levelIds([], null)).toEqual([])
    expect(levelIds([], 1)).toBeNull()
  })
})

describe("moveWithinLevel", () => {
  const ids = [1, 2, 3, 4]

  it.each([
    [0, 3, [2, 3, 4, 1]],
    [3, 0, [4, 1, 2, 3]],
    [1, 2, [1, 3, 2, 4]],
    [2, 1, [1, 3, 2, 4]],
    [2, 2, [1, 2, 3, 4]],
  ])("%i → %i", (from, to, expected) => {
    expect(moveWithinLevel(ids, from, to)).toEqual(expected)
  })

  it("không sửa mảng đầu vào", () => {
    const input = [1, 2, 3]
    moveWithinLevel(input, 0, 2)
    expect(input).toEqual([1, 2, 3])
  })

  it.each([
    [-1, 0],
    [0, 4],
    [4, 0],
    [0.5, 1],
    [Number.NaN, 0],
  ])("chỉ số ngoài phạm vi (%d, %d) → null", (from, to) => {
    expect(moveWithinLevel(ids, from, to)).toBeNull()
  })

  it("mảng 1 phần tử: chỉ 0 → 0 hợp lệ; mảng rỗng → null", () => {
    expect(moveWithinLevel([7], 0, 0)).toEqual([7])
    expect(moveWithinLevel([7], 0, 1)).toBeNull()
    expect(moveWithinLevel([], 0, 0)).toBeNull()
  })
})

describe("applyLevelOrder", () => {
  it("đổi thứ tự gốc, giữ nguyên con, cập nhật sortOrder", () => {
    const next = applyLevelOrder(tree, {
      parentId: null,
      orderedIds: [3, 1, 2],
    })
    expect(next.map((r) => r.id)).toEqual([3, 1, 2])
    expect(next.map((r) => r.sortOrder)).toEqual([0, 1, 2])
    expect(next[1].children.map((c) => c.id)).toEqual([11, 12, 13])
  })

  it("đổi con một gốc không đụng gốc khác (giữ nguyên tham chiếu)", () => {
    const next = applyLevelOrder(tree, {
      parentId: 1,
      orderedIds: [13, 11, 12],
    })
    expect(next[0].children.map((c) => c.id)).toEqual([13, 11, 12])
    expect(next[1]).toBe(tree[1])
    expect(next[2]).toBe(tree[2])
  })

  it.each([
    ["thiếu id", { parentId: null, orderedIds: [1, 2] }],
    ["thừa id", { parentId: null, orderedIds: [1, 2, 3, 4] }],
    ["trùng id", { parentId: null, orderedIds: [1, 1, 2] }],
    ["id của cấp khác", { parentId: 1, orderedIds: [11, 12, 31] }],
    ["cấp không tồn tại", { parentId: 999, orderedIds: [] }],
  ])("%s → trả cây cũ", (_label, body) => {
    expect(applyLevelOrder(tree, body)).toBe(tree)
  })

  it("không sửa object đầu vào", () => {
    const snapshot = structuredClone(tree)
    applyLevelOrder(tree, { parentId: 1, orderedIds: [12, 13, 11] })
    applyLevelOrder(tree, { parentId: null, orderedIds: [2, 3, 1] })
    expect(tree).toEqual(snapshot)
  })
})

describe("groupByRoot", () => {
  it("mỗi gốc một nhóm, kèm các con đang hiện theo thứ tự", () => {
    const groups = groupByRoot(flattenCategoryTree(tree, new Set()))
    expect(groups.map((g) => g.root.category.id)).toEqual([1, 2, 3])
    expect(groups.map((g) => g.children.map((c) => c.category.id))).toEqual([
      [11, 12, 13],
      [],
      [31, 32],
    ])
  })

  it("gốc thu gọn → nhóm không có con", () => {
    const groups = groupByRoot(flattenCategoryTree(tree, new Set([1])))
    expect(groups[0].children).toEqual([])
    expect(groups[2].children).toHaveLength(2)
  })

  it("rỗng → []; dòng con đứng đầu (không có gốc) bị bỏ qua", () => {
    expect(groupByRoot([])).toEqual([])
    const rows = flattenCategoryTree([drinks], new Set())
    expect(groupByRoot(rows.slice(1))).toEqual([])
  })
})

describe("planLevelMove", () => {
  it("cấp gốc: chuyển lên đầu", () => {
    expect(planLevelMove(tree, null, 2, 0)).toEqual({
      body: { parentId: null, orderedIds: [3, 1, 2] },
      moved: hiddenRoot,
      position: 1,
      direction: "up",
      levelParent: null,
    })
  })

  it("cấp con: chuyển xuống cuối, kèm cha của cấp", () => {
    expect(planLevelMove(tree, 1, 0, 2)).toEqual({
      body: { parentId: 1, orderedIds: [12, 13, 11] },
      moved: drinks.children[0],
      position: 3,
      direction: "down",
      levelParent: drinks,
    })
  })

  it("cùng vị trí → null (không gửi gì)", () => {
    expect(planLevelMove(tree, null, 1, 1)).toBeNull()
  })

  it("chỉ số ngoài phạm vi → null", () => {
    expect(planLevelMove(tree, null, 0, 3)).toBeNull()
    expect(planLevelMove(tree, null, -1, 0)).toBeNull()
    expect(planLevelMove(tree, 2, 0, 1)).toBeNull()
  })

  it("cấp không tồn tại hoặc id của danh mục con → null", () => {
    expect(planLevelMove(tree, 99, 0, 1)).toBeNull()
    expect(planLevelMove(tree, 11, 0, 1)).toBeNull()
  })

  it("không sửa cây đầu vào", () => {
    const before = structuredClone(tree)
    planLevelMove(tree, 1, 0, 2)
    expect(tree).toEqual(before)
  })
})

describe("planStepMove", () => {
  it("gốc ở vị trí 2 chuyển lên → vị trí 1", () => {
    const move = planStepMove(tree, 2, "up")
    expect(move?.body).toEqual({ parentId: null, orderedIds: [2, 1, 3] })
    expect(move?.position).toBe(1)
    expect(move?.direction).toBe("up")
  })

  it("con chuyển xuống trong đúng cấp của nó", () => {
    expect(planStepMove(tree, 11, "down")?.body).toEqual({
      parentId: 1,
      orderedIds: [12, 11, 13],
    })
  })

  it("đầu cấp chuyển lên / cuối cấp chuyển xuống → null", () => {
    expect(planStepMove(tree, 1, "up")).toBeNull()
    expect(planStepMove(tree, 3, "down")).toBeNull()
    expect(planStepMove(tree, 13, "down")).toBeNull()
  })

  it("cấp 1 phần tử hoặc không tìm thấy → null", () => {
    expect(planStepMove([spices], 2, "down")).toBeNull()
    expect(planStepMove(tree, 99, "up")).toBeNull()
    expect(planStepMove([], 1, "up")).toBeNull()
  })
})
