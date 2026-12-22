import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import pluginQuery from '@tanstack/eslint-plugin-query'
import { defineConfig, globalIgnores } from 'eslint/config'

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
])
