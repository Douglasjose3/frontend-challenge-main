/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { kurio: { ink: '#120c09', panel: '#21140f', cocoa: '#2d1b14', amber: '#d98e48', cream: '#f3eee8' } },
      fontFamily: { mono: ['"SFMono-Regular"', 'Consolas', '"Liberation Mono"', 'monospace'] },
    },
  },
  plugins: [],
}
