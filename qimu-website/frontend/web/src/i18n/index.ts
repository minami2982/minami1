/**
 * i18n 初始化（react-i18next）
 *
 * 中国演示版：固定中文，不做中英文切换。
 * - lng 固定为 'zh'，不再读取 localStorage、不监听语言变化
 * - 仍保留 zh/en 资源表（zh 为全部 UI 文案；en 仅作 fallback 占位），
 *   后续如需恢复多语言，只需把 lng 改为动态值并恢复切换逻辑
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from './en';
import { zh } from './zh';

i18n.use(initReactI18next).init({
  resources: {
    zh: { translation: zh },
    en: { translation: en },
  },
  lng: 'zh', // 固定中文（中国演示版）
  fallbackLng: 'zh',
  interpolation: { escapeValue: false },
});

// 中国演示版固定 zh-CN
document.documentElement.lang = 'zh-CN';

export default i18n;
