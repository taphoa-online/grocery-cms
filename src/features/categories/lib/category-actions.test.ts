import { describe, expect, it } from "vitest"

import { makeCategory, makeRoot } from "../test/category-fixtures"
import {
  needsHideConfirmation,
  parentOptions,
  rowActions,
} from "./category-actions"
import { flattenCategoryTree } from "./category-tree"
import type { CategoryRow, TreeSummary } from "./types"

const children = (n: number, from = 100) =>
  Array.from({ length: n }, (_, i) => ({ id: from + i }))

const full = makeRoot({ id: 1, name: "Full" }, children(50, 100))
const almost = makeRoot({ id: 2, name: "Almost" }, children(49, 200))
const empty = makeRoot({ id: 3, name: "Empty" })
const tree = [full, almost, empty]

const summary: TreeSummary = { total: 102, hidden: 0, atTotalLimit: false }
const rows = flattenCategoryTree(tree, new Set())
const row = (id: number) =>
  rows.find((r) => r.category.id === id) as CategoryRow

describe("rowActions", () => {
  it("Sửa luôn bật", () => {
    expect(rowActions(row(1), 3, summary).edit).toEqual({ enabled: true })
    expect(rowActions(row(100), 50, summary).edit).toEqual({ enabled: true })
  })

  it("dòng con không có Thêm danh mục con", () => {
    expect(rowActions(row(100), 50, summary).addChild).toBeNull()
  })

  it("gốc 50/50 khoá Thêm danh mục con; 49/50 bật", () => {
    expect(rowActions(row(1), 3, summary).addChild).toEqual({
      enabled: false,
      reason: "parentFull",
    })
    expect(rowActions(row(2), 3, summary).addChild).toEqual({ enabled: true })
  })

  it("đủ 500 toàn hệ thống khoá Thêm danh mục con", () => {
    expect(
      rowActions(row(3), 3, { ...summary, atTotalLimit: true }).addChild
    ).toEqual({ enabled: false, reason: "totalLimit" })
  })

  it("đầu cấp khoá Chuyển lên, cuối cấp khoá Chuyển xuống", () => {
    const first = rowActions(row(1), 3, summary)
    expect(first.moveUp).toEqual({ enabled: false, reason: "firstInLevel" })
    expect(first.moveDown).toEqual({ enabled: true })
    const last = rowActions(row(3), 3, summary)
    expect(last.moveUp).toEqual({ enabled: true })
    expect(last.moveDown).toEqual({ enabled: false, reason: "lastInLevel" })
    expect(rowActions(row(101), 50, summary).moveUp).toEqual({ enabled: true })
  })

  it("cấp 1 phần tử khoá cả hai hướng", () => {
    const [only] = flattenCategoryTree([empty], new Set())
    const a = rowActions(only, 1, summary)
    expect(a.moveUp).toEqual({ enabled: false, reason: "onlyInLevel" })
    expect(a.moveDown).toEqual({ enabled: false, reason: "onlyInLevel" })
  })

  it("ẩn/hiện theo visible hiện tại", () => {
    expect(rowActions(row(1), 3, summary).toggleVisibility).toEqual({
      enabled: true,
      next: false,
    })
    const hiddenRow = {
      ...row(3),
      category: { ...row(3).category, visible: false },
    }
    expect(rowActions(hiddenRow, 3, summary).toggleVisibility.next).toBe(true)
  })

  it("còn con khoá Xoá; gốc rỗng và dòng con bật", () => {
    expect(rowActions(row(1), 3, summary).remove).toEqual({
      enabled: false,
      reason: "hasChildren",
    })
    expect(rowActions(row(3), 3, summary).remove).toEqual({ enabled: true })
    expect(rowActions(row(100), 50, summary).remove).toEqual({ enabled: true })
  })
})

describe("parentOptions", () => {
  it("tạo mới: mọi gốc, gốc đủ 50 khoá", () => {
    expect(
      parentOptions(tree, { kind: "create", presetParentId: null })
    ).toEqual({
      locked: false,
      options: [
        {
          id: 1,
          name: "Full",
          childCount: 50,
          state: { enabled: false, reason: "parentFull" },
        },
        { id: 2, name: "Almost", childCount: 49, state: { enabled: true } },
        { id: 3, name: "Empty", childCount: 0, state: { enabled: true } },
      ],
    })
  })

  it("chỉ gốc làm cha (không có dòng con nào trong lựa chọn)", () => {
    const field = parentOptions(tree, { kind: "create", presetParentId: 2 })
    expect(field.locked).toBe(false)
    if (!field.locked) expect(field.options.map((o) => o.id)).toEqual([1, 2, 3])
  })

  it("cây rỗng → không có lựa chọn", () => {
    expect(parentOptions([], { kind: "create", presetParentId: null })).toEqual(
      { locked: false, options: [] }
    )
  })

  it("sửa danh mục con của gốc đủ 50: gốc đó vẫn chọn được (là cha hiện tại)", () => {
    const field = parentOptions(tree, {
      kind: "edit",
      id: 100,
      version: 0,
      slug: "x",
    })
    expect(field.locked).toBe(false)
    if (!field.locked)
      expect(field.options[0]).toMatchObject({
        id: 1,
        state: { enabled: true },
      })
  })

  it("sửa gốc không có con: loại chính nó", () => {
    const field = parentOptions(tree, {
      kind: "edit",
      id: 3,
      version: 0,
      slug: "x",
    })
    expect(field.locked).toBe(false)
    if (!field.locked) expect(field.options.map((o) => o.id)).toEqual([1, 2])
  })

  it("sửa gốc đang có con → trường khoá kèm số con", () => {
    expect(
      parentOptions(tree, { kind: "edit", id: 2, version: 0, slug: "x" })
    ).toEqual({ locked: true, reason: "hasChildren", childCount: 49 })
  })

  it("truyền giới hạn khác", () => {
    const field = parentOptions(
      tree,
      { kind: "create", presetParentId: null },
      49
    )
    if (!field.locked)
      expect(field.options[1].state).toEqual({
        enabled: false,
        reason: "parentFull",
      })
  })
})

describe("needsHideConfirmation", () => {
  const root = makeRoot({ id: 1 }, [
    { id: 11 },
    { id: 12, visible: false },
    { id: 13 },
  ])

  it("ẩn gốc còn con đang hiện → hỏi, kèm số con đang hiện", () => {
    expect(needsHideConfirmation(root, false)).toEqual({
      confirm: true,
      visibleChildCount: 2,
    })
  })

  it("gốc không có con / mọi con đều ẩn → không hỏi", () => {
    expect(needsHideConfirmation(makeRoot({ id: 2 }), false)).toEqual({
      confirm: false,
    })
    const allHidden = makeRoot({ id: 3 }, [{ id: 31, visible: false }])
    expect(needsHideConfirmation(allHidden, false)).toEqual({
      confirm: false,
    })
  })

  it("danh mục con → không hỏi", () => {
    expect(
      needsHideConfirmation(makeCategory({ id: 11, parentId: 1 }), false)
    ).toEqual({ confirm: false })
  })

  it("hiện lại → không hỏi", () => {
    expect(needsHideConfirmation({ ...root, visible: false }, true)).toEqual({
      confirm: false,
    })
  })

  it("gốc đã ẩn sẵn (giữ nguyên ẩn) → không hỏi", () => {
    expect(needsHideConfirmation({ ...root, visible: false }, false)).toEqual({
      confirm: false,
    })
  })
})
