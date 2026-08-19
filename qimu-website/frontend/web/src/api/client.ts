/**
 * API Client：axios 实例 + 语言参数注入（技术文档 §6.2.3）
 * - baseURL /api
 * - 每个请求自动注入 lang（从 localStorage 读取）
 */
import axios from 'axios';

const LANG_KEY = 'qimu_lang';

export function getLang(): 'zh' | 'en' {
  return (localStorage.getItem(LANG_KEY) as 'zh' | 'en') || 'zh';
}

export function setLang(lang: 'zh' | 'en') {
  localStorage.setItem(LANG_KEY, lang);
}

const client = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

client.interceptors.request.use((config) => {
  config.params = { ...config.params, lang: getLang() };
  return config;
});

/** 统一错误消息提取 */
export function errMsg(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const data = e.response?.data as { message?: string } | undefined;
    return data?.message || '请求失败，请稍后重试';
  }
  return '网络异常，请检查连接';
}

export default client;
