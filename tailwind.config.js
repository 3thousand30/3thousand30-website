// Every colour comes from a variable in tailwind.input.css, so the light and dark themes share all classes, hovers included.
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './*.html',
    './products/*.html',
    './use-cases/*.html',
    './_src/**/*.{njk,md,html,js}',
    './cookie-banner.js',
    './site.js',
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Space Mono', 'monospace'],
      },
      colors: {
        white: c('white'),
        black: c('black'),
        'retro-green': c('green'),
        'retro-amber': c('amber'),
        'warm-gray': c('warm'),
        gray: {
          200: c('gray-200'),
          300: c('gray-300'),
          400: c('gray-400'),
          500: c('gray-500'),
          600: c('gray-600'),
          700: c('gray-700'),
          800: c('gray-800'),
        },
        red: { 300: c('red') },
        cyan: { 400: c('cyan') },
        purple: { 400: c('purple') },
        sky: { 300: c('sky') },
      },
    },
  },
  plugins: [],
}
