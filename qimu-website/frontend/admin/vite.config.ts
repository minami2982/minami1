import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// 后台应用：Vite + React + TS + Ant Design
export default defineConfig({
  // base 路由：dev 用 /（直接访问 http://localhost:5174/），prod 用 /admin/（Nginx 子路径托管）
  // 通过环境变量手动覆盖：VITE_BASE=/admin/ pnpm build（否则默认 dev=/ prod=/admin/）
  base: process.env.NODE_ENV === 'production' ? '/admin/' : '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@shared': path.resolve(__dirname, '../shared/src'),
    },
  },
  server: {
    port: 5174,
    proxy: {
      '/api': {
        // 默认 8000；可用环境变量 VITE_API_TARGET 覆盖（如后端换端口/远程）
        target: process.env.VITE_API_TARGET || 'http://localhost:8000',
        changeOrigin: true,
      },
      '/uploads': {
        target: process.env.VITE_API_TARGET || 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    // 代码分割：AntD/React 独立 chunk，降低首屏（Phase 5 优化）
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          antd: ['antd', '@ant-design/icons'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
});
