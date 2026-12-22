import { describe, expect, it } from "vitest"

import { makeCategory } from "../test/category-fixtures"
import {
  buildCreatePayload,
  buildUpdatePayload,
  diffFormValues,
  emptyFormValues,
  isFormDirty,
  normalizeDescription,
  normalizeName,
  toFormValues,
  utf16Length,
  validateCategoryForm,
} from "./category-form"
import type { CategoryFormValues } from "./types"

const NFD_E = "e\u0302\u0303" // "ễ" tổ hợp
const NFC_E = "\u1EC5" // "ễ" dựng sẵn

const values = (v: Partial<CategoryFormValues> = {}): CategoryFormValues => ({
  name: "Bia",
  description: "",
  parentId: null,
  visible: true,
  ...v,
})

describe("normalizeName", () => {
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
    expect(normalizeName(input)).toBe(expected)
  })

  it("NFD → NFC", () => {
    expect(normalizeName(`Mi${NFD_E}n`)).toBe(`Mi${NFC_E}n`)
  })

  it("không đụng U+FEFF (backend không coi là khoảng trắng)", () => {
    expect(normalizeName("a\uFEFFb")).toBe("a\uFEFFb")
  })
})

describe("normalizeDescription", () => {
  it("bỏ khoảng trắng, dòng trống đầu cuối; giữ xuống dòng và khoảng trắng bên trong", () => {
    expect(
      normalizeDescription("\n\n  Nước ngọt, bia\n\nSữa  các loại \n\n")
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
    expect(normalizeDescription(input)).toBe(expected)
  })

  it("NFD → NFC", () => {
    expect(normalizeDescription(NFD_E)).toBe(NFC_E)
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

describe("validateCategoryForm", () => {
  it("hợp lệ → {}", () => {
    expect(validateCategoryForm(values())).toEqual({})
  })

  it.each([[""], ["   "], ["\n\t"]])("tên %j → required", (name) => {
    expect(validateCategoryForm(values({ name }))).toEqual({
      name: { key: "required" },
    })
  })

  it("tên 100 đạt, 101 → tooLong", () => {
    expect(validateCategoryForm(values({ name: "a".repeat(100) }))).toEqual({})
    expect(validateCategoryForm(values({ name: "a".repeat(101) }))).toEqual({
      name: { key: "tooLong", params: { max: 100 } },
    })
  })

  it("đếm sau chuẩn hoá: 101 ký tự có khoảng trắng thừa nhưng gộp còn 100 → đạt", () => {
    const name = `${"a".repeat(49)}  ${"b".repeat(50)}` // 101 → 100 sau gộp
    expect(name.length).toBe(101)
    expect(validateCategoryForm(values({ name }))).toEqual({})
  })

  it("đếm sau NFC: 100 chữ ễ tổ hợp (300 đơn vị) → đạt", () => {
    expect(validateCategoryForm(values({ name: NFD_E.repeat(100) }))).toEqual(
      {}
    )
  })

  it("emoji tính 2: 51 emoji = 102 → tooLong", () => {
    expect(
      validateCategoryForm(values({ name: "😀".repeat(51) })).name?.key
    ).toBe("tooLong")
  })

  it("mô tả 500 đạt, 501 lỗi, rỗng đạt", () => {
    expect(
      validateCategoryForm(values({ description: "a".repeat(500) }))
    ).toEqual({})
    expect(
      validateCategoryForm(values({ description: `  ${"a".repeat(500)}\n` }))
    ).toEqual({})
    expect(
      validateCategoryForm(values({ description: "a".repeat(501) }))
    ).toEqual({ description: { key: "tooLong", params: { max: 500 } } })
    expect(validateCategoryForm(values({ description: "   " }))).toEqual({})
  })

  it("báo cả hai trường cùng lúc", () => {
    expect(
      Object.keys(
        validateCategoryForm(values({ name: "", description: "a".repeat(501) }))
      )
    ).toEqual(["name", "description"])
  })
})

describe("emptyFormValues", () => {
  it("không có cha / có cha điền sẵn", () => {
    expect(emptyFormValues(null)).toEqual({
      name: "",
      description: "",
      parentId: null,
      visible: true,
    })
    expect(emptyFormValues(7).parentId).toBe(7)
  })
})

describe("buildCreatePayload", () => {
  it("chuẩn hoá tên, mô tả; chỉ 3 trường", () => {
    expect(
      buildCreatePayload(
        values({
          name: "  Nước   ngọt ",
          description: "\nNước ngọt, bia\nSữa các loại  \n",
          parentId: 1,
          visible: false,
        })
      )
    ).toEqual({
      name: "Nước ngọt",
      description: "Nước ngọt, bia\nSữa các loại",
      parentId: 1,
    })
  })

  it("mô tả rỗng → null; không có cha → null", () => {
    expect(
      buildCreatePayload(values({ description: "  ", parentId: null }))
    ).toEqual({ name: "Bia", description: null, parentId: null })
  })
})

describe("diffFormValues / isFormDirty", () => {
  it("giống nhau → [] / không bẩn", () => {
    expect(diffFormValues(values(), values())).toEqual([])
    expect(isFormDirty(values(), values())).toBe(false)
  })

  it("khác tên + cha", () => {
    expect(
      diffFormValues(values(), values({ name: "Rượu", parentId: 2 }))
    ).toEqual(["name", "parentId"])
  })

  it("chỉ khác khoảng trắng thừa → không tính", () => {
    expect(diffFormValues(values(), values({ name: "  Bia " }))).toEqual([])
  })

  it('mô tả "" so với khoảng trắng → không tính', () => {
    expect(
      diffFormValues(
        values({ description: "" }),
        values({ description: " \n" })
      )
    ).toEqual([])
  })

  it("khác visible, mô tả", () => {
    expect(
      diffFormValues(values(), values({ visible: false, description: "x" }))
    ).toEqual(["description", "visible"])
  })

  it("form mới chưa nhập → không bẩn; gõ rồi xoá về như cũ → không bẩn", () => {
    const initial = emptyFormValues(null)
    expect(isFormDirty(initial, emptyFormValues(null))).toBe(false)
    expect(isFormDirty(initial, { ...initial, name: "a" })).toBe(true)
    expect(isFormDirty(initial, { ...initial, name: "" })).toBe(false)
  })
})

describe("toFormValues", () => {
  it('mô tả null → ""; giữ cha, hiển thị', () => {
    expect(
      toFormValues(
        makeCategory({ id: 5, name: "Bia", parentId: 1, visible: false })
      )
    ).toEqual({ name: "Bia", description: "", parentId: 1, visible: false })
  })

  it("giữ mô tả nhiều dòng; gốc → parentId null", () => {
    expect(
      toFormValues(makeCategory({ id: 5, description: "a\nb" }))
    ).toMatchObject({ description: "a\nb", parentId: null })
  })
})

describe("buildUpdatePayload", () => {
  it("đủ 5 trường, đã chuẩn hoá, kèm version", () => {
    expect(
      buildUpdatePayload(
        values({
          name: " Bánh  kẹo & Snack ",
          description: "  ",
          parentId: null,
          visible: false,
        }),
        7
      )
    ).toEqual({
      name: "Bánh kẹo & Snack",
      description: null,
      parentId: null,
      visible: false,
      version: 7,
    })
  })

  it("version 0 vẫn gửi", () => {
    expect(buildUpdatePayload(values({ parentId: 2 }), 0)).toMatchObject({
      parentId: 2,
      version: 0,
    })
  })

  it("toFormValues rồi buildUpdatePayload không đổi dữ liệu", () => {
    const c = makeCategory({
      id: 5,
      name: "Bia",
      description: "Lon\nChai",
      parentId: 1,
      version: 3,
    })
    expect(buildUpdatePayload(toFormValues(c), c.version)).toEqual({
      name: "Bia",
      description: "Lon\nChai",
      parentId: 1,
      visible: true,
      version: 3,
    })
  })
})
