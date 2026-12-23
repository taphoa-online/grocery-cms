import { describe, expect, it } from "vitest"

import { checkImageFiles } from "./image-files"

const file = (name: string, size = 1000, type = "image/jpeg") => ({
  name,
  size,
  type,
})
const MB5 = 5_242_880

describe("checkImageFiles", () => {
  it.each([
    [file("a.jpg"), null],
    [file("a.png", 1, "image/png"), null],
    [file("a.webp", 1, "image/webp"), null],
    [file("a.jpg", MB5), null],
    [file("a.jpg", MB5 + 1), "tooLarge"],
    [file("a.jpg", 0), "empty"],
    [file("a.heic", 1, "image/heic"), "wrongType"],
    [file("a.gif", 1, "image/gif"), "wrongType"],
    [file("a.jpg", 1, "application/pdf"), "wrongType"],
    [file("a.WEBP", 1, ""), null],
    [file("a.heic", 1, ""), "wrongType"],
    [file("jpg", 1, ""), "wrongType"],
  ])("%j → %j", (f, expected) => {
    expect(checkImageFiles([f], 0)).toEqual([expected])
  })

  it("đang có 6 ảnh, chọn 4 → nhận 2 tệp đầu", () => {
    const files = ["a", "b", "c", "d"].map((n) => file(`${n}.jpg`))
    expect(checkImageFiles(files, 6)).toEqual([null, null, "noSlot", "noSlot"])
  })

  it("tệp hỏng không chiếm chỗ", () => {
    expect(
      checkImageFiles([file("a.jpg", 0), file("b.jpg"), file("c.jpg")], 7)
    ).toEqual(["empty", null, "noSlot"])
  })

  it("đã đủ hoặc quá 8 → loại hết; không chọn gì → rỗng", () => {
    expect(checkImageFiles([file("a.jpg")], 8)).toEqual(["noSlot"])
    expect(checkImageFiles([file("a.jpg")], 9)).toEqual(["noSlot"])
    expect(checkImageFiles([], 0)).toEqual([])
  })
})
