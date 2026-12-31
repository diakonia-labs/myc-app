const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');
const tailwind = require('eslint-plugin-tailwindcss');

module.exports = defineConfig([
  globalIgnores([
    '.expo/',
    'android/',
    'coverage/',
    'dist/',
    'dist-electron/',
    'ios/',
    'playwright-report/',
    'public/@powersync/',
    'test-results/',
    'expo-env.d.ts',
    'src/theme/typography.generated.ts',
    'tailwind.tokens.cjs',
  ]),
  expoConfig,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    files: ['src/**/*.tsx'],
    plugins: { tailwindcss: tailwind },
    settings: {
      tailwindcss: { callees: ['cn', 'cva'], config: require.resolve('./tailwind.config.js') },
    },
    rules: {
      // TypeScript doesn't check class names, and unknown ones are silently ignored.
      'tailwindcss/no-custom-classname': 'error',
      'tailwindcss/no-contradicting-classname': 'error',
    },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['**/__tests__/**', '**/*.test.tsx'],
    rules: {
      // Every text goes through the translation files.
      'react/jsx-no-literals': 'error',
    },
  },
  prettierConfig,
]);
