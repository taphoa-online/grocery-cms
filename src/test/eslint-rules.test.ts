// @vitest-environment node
// Kiểm luật ESLint tự đặt thật sự bắt lỗi (tránh trường hợp luật bị tắt mà không ai biết).
import { ESLint } from "eslint"
import { describe, expect, it } from "vitest"

// cwd mặc định là thư mục gốc repo (nơi chạy vitest) nên đọc đúng eslint.config.js.
const eslint = new ESLint()

async function rulesHit(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath })
  return result.messages.map((m) => m.ruleId)
}

describe("luật chặn chữ tiếng Việt viết thẳng", () => {
  it.each([
    ["chữ trong JSX", "export const A = () => <p>Danh mục</p>\n"],
    ["thuộc tính JSX", 'export const A = () => <button aria-label="Đóng" />\n'],
    ["chuỗi thường", 'export const s = "Đã lưu thay đổi"\n'],
    ["template string", "export const f = (n: number) => `Còn ${n} mục`\n"],
    ["chữ hoa có dấu", 'export const s = "ĐỒ UỐNG"\n'],
  ])("bắt %s", async (_, code) => {
    expect(await rulesHit(code, "src/components/x.tsx")).toContain(
      "no-restricted-syntax"
    )
  })

  it("không bắt chữ không dấu, comment và chuỗi kỹ thuật", async () => {
    const code = [
      "// Chú thích tiếng Việt được phép",
      'export const path = "/categories"',
      'export const A = () => <p className="text-ink">{path}</p>',
      "",
    ].join("\n")

    expect(await rulesHit(code, "src/components/x.tsx")).toEqual([])
  })

  it.each([
    "src/locales/vi.ts",
    "src/components/x.test.tsx",
    "src/mocks/handlers.ts",
  ])("cho phép trong %s", async (filePath) => {
    expect(await rulesHit('export const s = "Đồ uống"\n', filePath)).toEqual([])
  })
})

describe("luật chặn import thẳng gói cn", () => {
  it("bắt import từ 'cn' ngoài src/lib/utils.ts", async () => {
    expect(
      await rulesHit('import { cn } from "cn"\nexport { cn }\n', "src/x.ts")
    ).toContain("no-restricted-imports")
  })
})

describe("luật chặn import @dnd-kit", () => {
  const code =
    'import { isSortable } from "@dnd-kit/react/sortable"\nexport { isSortable }\n'

  it("bắt ở nơi khác", async () => {
    expect(
      await rulesHit(code, "src/features/products/components/x.tsx")
    ).toContain("no-restricted-imports")
  })

  it.each([
    "src/features/categories/components/sortable-level.tsx",
    "src/features/products/components/sortable-images.tsx",
  ])("cho phép ở %s", async (filePath) => {
    expect(await rulesHit(code, filePath)).toEqual([])
  })
})
