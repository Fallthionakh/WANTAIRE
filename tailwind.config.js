/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50:'#ecfdf5',100:'#d1fae5',200:'#a7f3d0',300:'#6ee7b7',400:'#34d399',500:'#10b981',600:'#059669',700:'#047857',800:'#065f46',900:'#064e3b' },
        accent: { 400:'#fb923c',500:'#f97316',600:'#ea580c' },
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"','system-ui','sans-serif'] },
      boxShadow: {
        soft: '0 1px 2px rgba(28,25,23,0.04), 0 4px 16px -6px rgba(28,25,23,0.08)',
        lift: '0 2px 4px rgba(28,25,23,0.04), 0 12px 32px -12px rgba(28,25,23,0.18)',
      },
    },
  },
  plugins: [],
}
