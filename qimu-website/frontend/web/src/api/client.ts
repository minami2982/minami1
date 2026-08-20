/**
 * API Client：axios 实例 + 语言参数注入
 * 中国演示版：固定注入 lang=zh（不再读取 localStorage、不提供切换）
 */
import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

client.interceptors.request.use((config) => {
  // 中国演示版：始终请求中文回退内容（服务端按 lang=zh 返回）
  config.params = { ...config.params, lang: 'zh' };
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
