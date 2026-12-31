const expoPreset = require('jest-expo/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/test/css-stub.js',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // @rn-primitives publishes untranspiled JSX, and @powersync only ES modules.
  transformIgnorePatterns: expoPreset.transformIgnorePatterns.map((pattern) =>
    pattern.replace('(?!(', '(?!(@rn-primitives|@powersync|'),
  ),
  // e2e/ runs with Playwright.
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/android/',
    '<rootDir>/e2e/',
    '<rootDir>/ios/',
  ],
};
