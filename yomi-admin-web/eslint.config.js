import js from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// 禁止在 class 中使用 Tailwind arbitrary values，约束所有样式走设计 token。
const arbitraryValuePattern =
  '(^|\\s)(?:p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|w|h|size|min-w|min-h|max-w|max-h|gap|gap-x|gap-y|space-x|space-y|text|bg|border|border-t|border-b|border-l|border-r|rounded|top|right|bottom|left|inset|inset-x|inset-y|translate-x|translate-y|scale|rotate|z|leading|tracking|opacity|shadow|ring|outline|fill|stroke|font|from|via|to)-\\[[^\\]]+\\]'

const noArbitrarySyntax = [
  'error',
  {
    selector: `Literal[value=/${arbitraryValuePattern}/]`,
    message: '禁止 Tailwind arbitrary values，请使用设计 token 或标准刻度。',
  },
  {
    selector: `TemplateElement[value.raw=/${arbitraryValuePattern}/]`,
    message: '禁止 Tailwind arbitrary values，请使用设计 token 或标准刻度。',
  },
  {
    selector: 'Literal[value=/#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z])/]',
    message: '禁止在组件代码中写裸色值，请使用设计 token。',
  },
]

export default tseslint.config(
  {
    ignores: [
      'dist',
      'coverage',
      'playwright-report',
      'test-results',
      'src/api/schema.d.ts',
      'public/mockServiceWorker.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat['recommended-latest'],
  jsxA11y.flatConfigs.recommended,
  prettier,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      'no-restricted-syntax': noArbitrarySyntax,
      // React Compiler 的副作用/引用规则会误报表单重置等常规同步逻辑，保留核心 hooks 规则
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/incompatible-library': 'off',
      // 可滚动表格容器需要 tabIndex=0 才能键盘滚动（axe scrollable-region-focusable）
      'jsx-a11y/no-noninteractive-tabindex': ['error', { roles: ['region'], tags: [] }],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'antd',
                '@mui/*',
                'element-plus',
                '@radix-ui/*',
                '@headlessui/*',
                'react-aria-components',
                '@chakra-ui/*',
              ],
              message: '项目只使用 Base UI 与自研源码内化组件，不引入成品 UI 库或其他 headless 原语。',
            },
          ],
        },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['src/api/schema.d.ts'],
    rules: {
      'no-restricted-syntax': 'off',
    },
  },
  {
    files: [
      '*.config.ts',
      '*.config.js',
      'scripts/**/*.mjs',
      'e2e/**/*.ts',
      'src/test/**/*.ts',
      'src/**/*.test.{ts,tsx}',
    ],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
  },
)
