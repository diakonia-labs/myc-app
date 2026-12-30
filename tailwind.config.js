const plugin = require('tailwindcss/plugin');

const tokens = require('./tailwind.tokens.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}', '!./src/**/__tests__/**', '!./src/**/*.test.{ts,tsx}'],
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  // These scales replace Tailwind's, so only values from Penpot exist.
  theme: {
    colors: { transparent: 'transparent', current: 'currentColor', ...tokens.colors },
    spacing: { 0: '0px', ...tokens.spacing },
    borderRadius: { none: '0px', ...tokens.borderRadius },
    borderWidth: { DEFAULT: tokens.borderWidth.thin, 0: '0px', ...tokens.borderWidth },
    fontFamily: tokens.fontFamily,
    fontWeight: tokens.fontWeight,
    boxShadow: { none: 'none', ...tokens.boxShadow },
    extend: {
      width: tokens.size,
      minWidth: tokens.size,
      height: tokens.size,
      minHeight: tokens.size,
    },
  },
  plugins: [plugin(({ addUtilities }) => addUtilities(tokens.typography))],
};
