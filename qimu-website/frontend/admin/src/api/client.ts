/**
 * 后台 API Client：token 注入 + 401 静默刷新重试（技术文档 §7.1）
 */
import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { auth } from './auth';

const client = axios.create({
  baseURL: '/api/admin',
  timeout: 20000,
});

// 请求注入 Bearer
client.interceptors.request.use((config) => {
  const token = auth.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 401 → 静默刷新重试一次；失败则清空登录态
let refreshing: Promise<string | null> | null = null;

async function tryRefresh(): Promise<string | null> {
  const refreshToken = auth.getRefresh();
  if (!refreshToken) return null;
  try {
    const r = await axios.post('/api/admin/refresh', { refresh_token: refreshToken });
    const data = r.data as { access_token: string; refresh_token: string; user: never };
    auth.save(data.access_token, data.refresh_token, auth.getUser()!);
    return data.access_token;
  } catch {
    auth.clear();
    return null;
  }
}

client.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retried?: boolean };
    if (error.response?.status === 401 && original && !original._retried) {
      original._retried = true;
      refreshing = refreshing || tryRefresh();
      const newToken = await refreshing;
      refreshing = null;
      if (newToken) {
        original.headers = { ...original.headers, Authorization: `Bearer ${newToken}` };
        return client(original);
      }
      // 刷新失败：跳登录页（后台 base=/admin/，必须带前缀，否则 404）
      window.location.href = '/admin/login';
    }
    return Promise.reject(error);
  },
);

/** 业务错误消息提取 */
export function errMsg(e: unknown): string {
  if (axios.isAxiosError(e)) {
    const data = e.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
    if (e.response?.status === 401) return '登录已过期，请重新登录';
  }
  return '请求失败，请稍后重试';
}

/** 上传图片/简历（先传拿 URL，再随业务表单提交） */
export async function uploadFile(file: File, kind: 'image' | 'resume'): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);
  const r = await client.post<{ url: string }>(`/upload/${kind}`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return r.data.url;
}

export default client;
