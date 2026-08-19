/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // 前台「暖木风」色板（UIUX 规范 §3.1）
      colors: {
        cream: '#FBF8F3',
        walnut: '#6B4A35',
        'walnut-dark': '#4A3225',
        wood: '#A9744F',
        ink: '#2B211B',
        muted: '#8C7F72',
        line: '#E7DFD3',
      },
      fontFamily: {
        serif: ["'Noto Serif SC'", "'Cormorant Garamond'", 'serif'],
        sans: ["'Noto Sans SC'", 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'card-hover': '0 12px 30px rgba(75, 50, 37, 0.12)',
      },
    },
  },
  plugins: [],
};
