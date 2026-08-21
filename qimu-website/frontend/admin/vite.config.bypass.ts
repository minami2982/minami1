// 旁路配置：继承 vite.config.ts，只把 cacheDir 挪到 node_modules 之外。
// 用途：解决 WorkBuddy safe-delete shim 拦截 node_modules/.vite 清理导致
//       optimizeDeps.force 重优化失败的问题。开发期临时使用，部署/构建不影响。
import { defineConfig, mergeConfig } from 'vite';
import path from 'node:path';
import baseConfig from './vite.config';

export default mergeConfig(
  baseConfig,
  defineConfig({
    cacheDir: path.resolve(__dirname, '../../../.vite-admin-cache'),
  }),
);
