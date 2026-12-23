import { describe, expect, it } from "vitest"

const sources = import.meta.glob<string>("/src/**/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
})

/** Các chuỗi class vừa tắt outline vừa trông chờ outline để hiện focus. */
function brokenFocusOutlines(source: string): string[] {
  return (source.match(/"[^"\n]*"/g) ?? []).filter(
    (text) =>
      /(^|[\s"])outline-none(?=[\s"])/.test(text) &&
      /focus(-visible)?:outline-\d/.test(text)
  )
}

describe("viền focus (Tailwind 4: outline-none tắt luôn focus-visible:outline-2)", () => {
  it("nhận ra chuỗi class hỏng, bỏ qua viền làm bằng ring", () => {
    expect(
      brokenFocusOutlines('"p-2 outline-none focus-visible:outline-2"')
    ).toHaveLength(1)
    expect(
      brokenFocusOutlines('"outline-none focus-visible:ring-2"')
    ).toHaveLength(0)
    expect(brokenFocusOutlines('"focus-visible:outline-2"')).toHaveLength(0)
  })

  it("không component nào dùng cả hai", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(20)
    const broken = Object.entries(sources).filter(
      ([, source]) => brokenFocusOutlines(source).length > 0
    )
    expect(broken.map(([file]) => file)).toEqual([])
  })
})
