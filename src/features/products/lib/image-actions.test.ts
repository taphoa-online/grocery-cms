import { describe, expect, it } from "vitest"

import { makeImage } from "../test/product-fixtures"
import { applyImageOrder, imageActions, planImageOrder } from "./image-actions"

const images = [makeImage(1), makeImage(2, 1), makeImage(3, 2)]
const idle = { reorder: false, remove: false }
const on = { enabled: true }
const off = (reason: string) => ({ enabled: false, reason })

describe("planImageOrder", () => {
  it.each([
    [2, 0, [3, 1, 2]],
    [0, 1, [2, 1, 3]],
    [1, 1, null],
    [3, 0, null],
    [0, 3, null],
    [-1, 0, null],
  ])("%i → %i", (from, to, expected) => {
    expect(planImageOrder(images, from, to)).toEqual(expected)
  })
})

describe("applyImageOrder", () => {
  it("đổi thứ tự và sortOrder, không sửa đầu vào", () => {
    const next = applyImageOrder(images, [3, 1, 2])
    expect(next.map((i) => [i.id, i.sortOrder])).toEqual([
      [3, 0],
      [1, 1],
      [2, 2],
    ])
    expect(images.map((i) => i.id)).toEqual([1, 2, 3])
  })

  it.each([[[3, 1]], [[1, 2, 3, 4]], [[1, 2, 9]], [[1, 1, 2]], [[]]])(
    "id lệch %j → giữ nguyên",
    (ids) => {
      expect(applyImageOrder(images, ids)).toBe(images)
    }
  )
})

describe("imageActions", () => {
  it("ảnh đầu, giữa, cuối", () => {
    expect(imageActions(0, 3, idle)).toEqual({
      makeCover: off("first"),
      moveForward: off("first"),
      moveBack: on,
      remove: on,
    })
    expect(imageActions(1, 3, idle)).toEqual({
      makeCover: on,
      moveForward: on,
      moveBack: on,
      remove: on,
    })
    expect(imageActions(2, 3, idle).moveBack).toEqual(off("last"))
  })

  it("chỉ một ảnh → chỉ gỡ được", () => {
    expect(imageActions(0, 1, idle)).toEqual({
      makeCover: off("first"),
      moveForward: off("first"),
      moveBack: off("last"),
      remove: on,
    })
  })

  it("đang bận → khoá, vẫn nêu lý do vị trí nếu có", () => {
    expect(imageActions(0, 2, { reorder: true, remove: true })).toEqual({
      makeCover: off("first"),
      moveForward: off("first"),
      moveBack: off("busy"),
      remove: off("busy"),
    })
    expect(imageActions(1, 3, { reorder: false, remove: true })).toMatchObject({
      makeCover: on,
      remove: off("busy"),
    })
  })
})
