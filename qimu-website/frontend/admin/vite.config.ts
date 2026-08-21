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
      // ckeditor5 装在 frontend/admin/node_modules/ckeditor5，但 pnpm 严格模式下
      // vite 解析 `ckeditor5/dist/ckeditor5.css` 这种子路径时会优先 lookup 父级
      // store 而失败。显式把 ckeditor5 别名到 admin 自己的副本，确保 css 子路径可解析。
      ckeditor5: path.resolve(__dirname, 'node_modules/ckeditor5'),
    },
    // pnpm 严格隔离下，ckeditor5 整套依赖树（@ckeditor/* 子包各自带嵌套副本）会被
    // 安装 ~30 次。vite 在 dev 模式下做 esbuild prebundle 时，会把这些副本 inline 进
    // ckeditor5.js 的同一份 vendor chunk，触发 ckeditor5-utils 的
    //   `if (globalThis.CKEDITOR_VERSION) throw new CKEditorError('ckeditor-duplicated-modules', ...)`
    // 守卫，导致页面打不开。dedupe 提示 vite 应保留单一实例。
    // 但从实践看 dedupe 单独不够稳定，所以再配合 scripts/patch-ckeditor-utils.mjs
    // （package.json postinstall 自动跑）旁路掉版本守卫的 throw，保留幂等赋值，
    // 是当前唯一稳的修复。
    dedupe: ['ckeditor5', 'fuzzysort'],
  },
  optimizeDeps: {
    // 把 ckeditor 生态交回 vite optimize。exclude 会让浏览器原生 ESM 去解析 UMD/CJS 间接依赖
    // （fuzzysort 是 UMD，浏览器找不到 `default` export 会抛错），且 `extnd` 这种 stale fetch
    // 走 native 会无声 SPA fallback 到 index.html。统一让 esbuild 预打包所有依赖，遇到找不到
    // 的包 vite 启动就明确报错，比浏览器里隐晦的"external doesn't exist"清晰得多。
    include: ['ckeditor5', 'fuzzysort'],
    // 每次启动强制重 optimizeDeps，避免与历史 .vite cache / 浏览器 stale URL 不一致。
    force: true,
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
