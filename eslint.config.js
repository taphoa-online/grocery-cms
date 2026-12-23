import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import pluginQuery from '@tanstack/eslint-plugin-query'
import { defineConfig, globalIgnores } from 'eslint/config'

// Chữ cái có dấu riêng của tiếng Việt. Chuỗi chứa một trong các chữ này coi là chữ giao diện.
const VI = 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ'
const VI_CHARS = `[${VI}${VI.toUpperCase()}]`
const NO_VI_MESSAGE =
  'Không viết chữ giao diện thẳng trong code: đưa vào src/locales/vi.ts rồi dùng t.xxx.'

// cn đã cấu hình token ở src/lib/utils.ts; import thẳng gói "cn" sẽ gộp sai class token.
const CN_IMPORT = {
  name: 'cn',
  message: 'Import cn từ "@/lib/utils" (đã khai báo token của DESIGN.md).',
}
// dnd-kit đang ở bản 0.x: gói gọn trong hai file để nâng bản chỉ phải sửa ở đó.
const DND_KIT_FILES = [
  'src/features/categories/components/sortable-level.tsx',
  'src/features/products/components/sortable-images.tsx',
]
const DND_KIT_IMPORT = {
  group: ['@dnd-kit/*'],
  message: `Chỉ ${DND_KIT_FILES.join(' và ')} được import @dnd-kit.`,
}

export default defineConfig([
  globalIgnores(['dist']),
  ...pluginQuery.configs['flat/recommended'],
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      'react-refresh/only-export-components': 'off',
      'no-restricted-imports': [
        'error',
        { paths: [CN_IMPORT], patterns: [DND_KIT_IMPORT] },
      ],
    },
  },
  {
    files: ['src/lib/utils.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [DND_KIT_IMPORT] }] },
  },
  {
    files: DND_KIT_FILES,
    rules: { 'no-restricted-imports': ['error', { paths: [CN_IMPORT] }] },
  },
  {
    // Chặn chữ tiếng Việt viết thẳng (JSX, chuỗi, template). Comment không bị chặn.
    // Giới hạn: chữ không dấu ("Luu") lọt qua — để code review bắt.
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/locales/**',
      'src/**/*.test.{ts,tsx}',
      'src/test/**',
      'src/mocks/**',
    ],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: `JSXText[value=/${VI_CHARS}/]`, message: NO_VI_MESSAGE },
        { selector: `Literal[value=/${VI_CHARS}/]`, message: NO_VI_MESSAGE },
        { selector: `TemplateElement[value.raw=/${VI_CHARS}/]`, message: NO_VI_MESSAGE },
      ],
    },
  },
])
