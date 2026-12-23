import { describe, expect, it } from "vitest"

import { paginationItems } from "./pagination"

const S = "gap-start"
const E = "gap-end"

describe("paginationItems", () => {
  it.each([
    [1, 0, []],
    [1, 1, [1]],
    [2, 3, [1, 2, 3]],
    [4, 7, [1, 2, 3, 4, 5, 6, 7]],
    [1, 8, [1, 2, 3, 4, 5, E, 8]],
    [4, 8, [1, 2, 3, 4, 5, E, 8]],
    [5, 8, [1, S, 4, 5, 6, 7, 8]],
    [5, 9, [1, S, 4, 5, 6, E, 9]],
    [50, 100, [1, S, 49, 50, 51, E, 100]],
    [100, 100, [1, S, 96, 97, 98, 99, 100]],
    [999, 100, [1, S, 96, 97, 98, 99, 100]],
    [0, 100, [1, 2, 3, 4, 5, E, 100]],
  ])("trang %i / %i", (page, total, expected) => {
    expect(paginationItems(page, total)).toEqual(expected)
  })

  it("không bao giờ quá 7 ô, luôn có trang hiện tại", () => {
    for (let page = 1; page <= 30; page++) {
      const items = paginationItems(page, 30)
      expect(items.length).toBeLessThanOrEqual(7)
      expect(items).toContain(page)
    }
  })
})
