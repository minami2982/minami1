/** @type {import('tailwindcss').Config} */
export default {
  // 后台使用 AntD 组件为主，Tailwind 仅用于布局辅助，禁用 preflight 避免样式冲突
  corePlugins: {
    preflight: false,
  },
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // 后台「Ant Design Pro」色板（UIUX 规范 §3.5）
      colors: {
        primary: '#1677ff',
        pro: '#001529',
        pro2: '#002140',
        probg: '#f0f2f5',
        ok: '#52c41a',
        warn: '#faad14',
        danger: '#ff4d4f',
        info: '#1677ff',
        line: '#f0f0f0',
        ink: 'rgba(0,0,0,0.88)',
        muted: 'rgba(0,0,0,0.45)',
      },
      boxShadow: {
        'pro-shadow': '0 1px 2px 0 rgba(0, 0, 0, 0.03), 0 1px 6px -1px rgba(0, 0, 0, 0.02), 0 2px 4px 0 rgba(0, 0, 0, 0.02)',
      },
    },
  },
  plugins: [],
};
