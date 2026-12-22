import { describe, expect, it } from "vitest"

import { parseSortGroupId, sortGroupId } from "./sort-groups"

describe("sortGroupId / parseSortGroupId", () => {
  it("cấp gốc ↔ root", () => {
    expect(sortGroupId(null)).toBe("root")
    expect(parseSortGroupId("root")).toBeNull()
  })

  it("con của gốc 12 ↔ child-12", () => {
    expect(sortGroupId(12)).toBe("child-12")
    expect(parseSortGroupId("child-12")).toBe(12)
  })

  it("đi một vòng giữ nguyên", () => {
    for (const level of [null, 0, 1, 999]) {
      expect(parseSortGroupId(sortGroupId(level))).toBe(level)
    }
  })

  it.each([
    [undefined],
    [null],
    [""],
    ["child-"],
    ["child-abc"],
    ["child-1-2"],
    ["Root"],
    [12],
  ])("nhóm lạ %j → undefined", (group) => {
    expect(parseSortGroupId(group)).toBeUndefined()
  })
})
