/**
 * i18n 初始化（react-i18next，localStorage 持久化，技术文档 §6.2.4）
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from './en';
import { zh } from './zh';

const saved = localStorage.getItem('qimu_lang') || 'zh';

i18n.use(initReactI18next).init({
  resources: {
    zh: { translation: zh },
    en: { translation: en },
  },
  lng: saved,
  fallbackLng: 'zh',
  interpolation: { escapeValue: false },
});

// html lang 随语言切换（UIUX §4.11）
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng === 'en' ? 'en' : 'zh-CN';
});

document.documentElement.lang = saved === 'en' ? 'en' : 'zh-CN';

export default i18n;
