import { describe, expect, it } from "vitest"

import { moveItem } from "./move-item"

describe("moveItem", () => {
  const ids = [1, 2, 3, 4]

  it.each([
    [0, 3, [2, 3, 4, 1]],
    [3, 0, [4, 1, 2, 3]],
    [1, 2, [1, 3, 2, 4]],
    [2, 1, [1, 3, 2, 4]],
    [2, 2, [1, 2, 3, 4]],
  ])("%i → %i", (from, to, expected) => {
    expect(moveItem(ids, from, to)).toEqual(expected)
  })

  it("không sửa mảng đầu vào", () => {
    const input = [1, 2, 3]
    moveItem(input, 0, 2)
    expect(input).toEqual([1, 2, 3])
  })

  it.each([
    [-1, 0],
    [0, 4],
    [4, 0],
    [0.5, 1],
    [Number.NaN, 0],
  ])("chỉ số ngoài phạm vi (%d, %d) → null", (from, to) => {
    expect(moveItem(ids, from, to)).toBeNull()
  })

  it("mảng 1 phần tử: chỉ 0 → 0 hợp lệ; mảng rỗng → null", () => {
    expect(moveItem([7], 0, 0)).toEqual([7])
    expect(moveItem([7], 0, 1)).toBeNull()
    expect(moveItem([], 0, 0)).toBeNull()
  })
})
