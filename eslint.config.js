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
      // cn đã cấu hình token ở src/lib/utils.ts; import thẳng gói "cn" sẽ gộp sai class token.
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'cn',
              message: 'Import cn từ "@/lib/utils" (đã khai báo token của DESIGN.md).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/lib/utils.ts'],
    rules: { 'no-restricted-imports': 'off' },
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
