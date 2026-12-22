import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // The package is pure: no React, no storage, no DOM libraries. jalaali-js is the only dependency.
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: ['react', 'react-dom', 'react/*', 'react-dom/*', 'dexie', 'fake-indexeddb*'], message: 'persian-kit must not import React or storage libraries.' }],
      }],
    },
  },
)
