import { describe, expect, it } from "vitest"

import { normalizeMultiline, normalizeText, utf16Length } from "./text"

const NFD_E = "e\u0302\u0303" // "ễ" tổ hợp
const NFC_E = "\u1EC5" // "ễ" dựng sẵn

describe("normalizeText", () => {
  it.each([
    ["  đồ   UỐNG \n", "đồ UỐNG"],
    ["Nước\tngọt", "Nước ngọt"],
    ["Nước\u00A0\u00A0ngọt", "Nước ngọt"], // NBSP
    ["Nước\u2028ngọt", "Nước ngọt"], // phân cách dòng Unicode
    ["a\r\n\r\nb", "a b"],
    ["", ""],
    ["   ", ""],
    [null, ""],
    [undefined, ""],
  ])("%j → %j", (input, expected) => {
    expect(normalizeText(input)).toBe(expected)
  })

  it("NFD → NFC", () => {
    expect(normalizeText(`Mi${NFD_E}n`)).toBe(`Mi${NFC_E}n`)
  })

  it("không đụng U+FEFF (backend không coi là khoảng trắng)", () => {
    expect(normalizeText("a\uFEFFb")).toBe("a\uFEFFb")
  })
})

describe("normalizeMultiline", () => {
  it("bỏ khoảng trắng, dòng trống đầu cuối; giữ xuống dòng và khoảng trắng bên trong", () => {
    expect(
      normalizeMultiline("\n\n  Nước ngọt, bia\n\nSữa  các loại \n\n")
    ).toBe("Nước ngọt, bia\n\nSữa  các loại")
  })

  it.each([
    ["", null],
    ["   ", null],
    ["\n \n", null],
    ["\u00A0", null],
    [null, null],
    [undefined, null],
  ])("%j → null", (input, expected) => {
    expect(normalizeMultiline(input)).toBe(expected)
  })

  it("NFD → NFC", () => {
    expect(normalizeMultiline(NFD_E)).toBe(NFC_E)
  })
})

describe("utf16Length", () => {
  it.each([
    ["", 0],
    ["a", 1],
    ["😀", 2],
    [NFC_E, 1],
    [NFD_E, 3],
  ])("%j → %i", (input, expected) => {
    expect(utf16Length(input)).toBe(expected)
  })
})
