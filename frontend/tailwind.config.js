/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'] },
      colors: {
        navy: { DEFAULT: '#1a365d', soft: '#26427a' },
        brand: { DEFAULT: '#c05621', dark: '#a84a1b', pale: '#e0a48a' },
        page: '#f3f3f8',
        panel: '#f7fafc',
        ink: '#2d3748',
        muted: '#5a6578',
        line: '#d9dee8',
        field: '#8a94a6',
        pill: '#e2e8f0',
        leaf: { DEFAULT: '#2f855a', pale: '#e6f4ec' },
        sun: { pale: '#fefcbf', ink: '#744210' },
        danger: '#c53030',
      },
      borderRadius: { card: '16px', field: '12px' },
      boxShadow: { card: '0 1px 3px rgba(26,54,93,.08)' },
    },
  },
  plugins: [],
};
