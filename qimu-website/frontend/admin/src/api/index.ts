/**
 * 后台管理 API（对齐后端 54 个路由 / 技术文档 §5.5）
 */
import type {
  AdminUser,
  Applicant,
  Banner,
  Booking,
  CaseItem,
  Category,
  Job,
  Milestone,
  News,
  PageBlock,
  Product,
  SiteSetting,
  PageResult,
} from '@shared/types';
import client, { uploadFile } from './client';
import { auth, type AuthUser } from './auth';

export type { AuthUser };

// ---------- 认证 ----------
export async function login(username: string, password: string) {
  const r = await client.post<{
    access_token: string;
    refresh_token: string;
    user: AuthUser;
  }>('/login', { username, password });
  auth.save(r.data.access_token, r.data.refresh_token, r.data.user);
  return r.data.user;
}

export async function fetchMe(): Promise<AuthUser> {
  const r = await client.get<AuthUser>('/me');
  return r.data;
}

export async function logout() {
  const refresh = auth.getRefresh();
  try {
    if (refresh) await client.post('/logout', { refresh_token: refresh });
  } finally {
    auth.clear();
  }
}

export async function fetchRoles(): Promise<{ id: number; name: string }[]> {
  const r = await client.get('/roles');
  return r.data;
}

// ---------- 分类 ----------
export const categoriesApi = {
  list: (params: { page?: number; page_size?: number; q?: string } = {}) =>
    client.get<PageResult<Category>>('/categories', { params }).then((r) => r.data),
  create: (data: Partial<Category>) => client.post<Category>('/categories', data).then((r) => r.data),
  update: (id: number, data: Partial<Category>) => client.put<Category>(`/categories/${id}`, data).then((r) => r.data),
  remove: (id: number, hard = false) => client.delete(`/categories/${id}`, { params: { hard } }),
};

// ---------- 产品 ----------
export const productsApi = {
  list: (params: { page?: number; page_size?: number; category_id?: number; status?: string; q?: string } = {}) =>
    client.get<PageResult<Product>>('/products', { params }).then((r) => r.data),
  create: (data: Partial<Product>) => client.post<Product>('/products', data).then((r) => r.data),
  update: (id: number, data: Partial<Product>) => client.put<Product>(`/products/${id}`, data).then((r) => r.data),
  remove: (id: number, hard = false) => client.delete(`/products/${id}`, { params: { hard } }),
};

// ---------- 案例 ----------
export const casesApi = {
  list: (params: { page?: number; page_size?: number; status?: string; q?: string } = {}) =>
    client.get<PageResult<CaseItem>>('/cases', { params }).then((r) => r.data),
  create: (data: Partial<CaseItem>) => client.post<CaseItem>('/cases', data).then((r) => r.data),
  update: (id: number, data: Partial<CaseItem>) => client.put<CaseItem>(`/cases/${id}`, data).then((r) => r.data),
  remove: (id: number, hard = false) => client.delete(`/cases/${id}`, { params: { hard } }),
};

// ---------- 新闻 ----------
export const newsApi = {
  list: (params: { page?: number; page_size?: number; cat?: string; is_published?: boolean; q?: string } = {}) =>
    client.get<PageResult<News>>('/news', { params }).then((r) => r.data),
  create: (data: Partial<News>) => client.post<News>('/news', data).then((r) => r.data),
  update: (id: number, data: Partial<News>) => client.put<News>(`/news/${id}`, data).then((r) => r.data),
  remove: (id: number, hard = false) => client.delete(`/news/${id}`, { params: { hard } }),
};

// ---------- 职位 ----------
export const jobsApi = {
  list: (params: { page?: number; page_size?: number; type?: string; status?: string; q?: string } = {}) =>
    client.get<PageResult<Job>>('/jobs', { params }).then((r) => r.data),
  create: (data: Partial<Job>) => client.post<Job>('/jobs', data).then((r) => r.data),
  update: (id: number, data: Partial<Job>) => client.put<Job>(`/jobs/${id}`, data).then((r) => r.data),
  remove: (id: number, hard = false) => client.delete(`/jobs/${id}`, { params: { hard } }),
};

// ---------- 应聘 ----------
export interface ApplicantRow extends Applicant {
  job_title: string | null;
}

export const applicantsApi = {
  list: (params: { page?: number; page_size?: number; job_id?: number; type?: string; status?: string; q?: string } = {}) =>
    client.get<PageResult<ApplicantRow>>('/applicants', { params }).then((r) => r.data),
  setStatus: (id: number, status: string) => client.put(`/applicants/${id}/status`, { status }),
  resumeUrl: (id: number) => `/api/admin/applicants/${id}/resume`,
};

// ---------- 预约 ----------
export const bookingsApi = {
  list: (params: { page?: number; page_size?: number; status?: string; q?: string } = {}) =>
    client.get<PageResult<Booking>>('/bookings', { params }).then((r) => r.data),
  setStatus: (id: number, status: string) => client.put(`/bookings/${id}/status`, { status }),
};

// ---------- 客户反馈 ----------
export interface FeedbackRow {
  id: number;
  name: string;
  contact: string;
  category: string;
  content: string;
  source: string | null;
  status: string;
  created_date: string;
}

export const feedbacksApi = {
  list: (params: { page?: number; page_size?: number; status?: string; q?: string } = {}) =>
    client.get<PageResult<FeedbackRow>>('/feedbacks', { params }).then((r) => r.data),
  setStatus: (id: number, status: string) => client.put(`/feedbacks/${id}/status`, { status }),
  remove: (id: number, hard = false) => client.delete(`/feedbacks/${id}`, { params: { hard } }),
};

// ---------- 密码管理（当前登录用户） ----------
export const passwordApi = {
  change: (oldPassword: string, newPassword: string) =>
    client.put('/me/password', { old_password: oldPassword, new_password: newPassword }).then((r) => r.data),
  forgot: (username: string, email: string) =>
    client.post('/password/forgot', { username, email }).then((r) => r.data),
};

// ---------- 页面板块 ----------
export const pagesApi = {
  getBlocks: (key: string) => client.get<PageBlock[]>(`/pages/${key}`).then((r) => r.data),
  updateBlock: (key: string, blockKey: string, data: Partial<PageBlock>) =>
    client.put<PageBlock>(`/pages/${key}/blocks/${blockKey}`, data).then((r) => r.data),
};

// ---------- 发展历程 ----------
export const milestonesApi = {
  list: () => client.get<Milestone[]>('/milestones').then((r) => r.data),
  create: (data: Partial<Milestone>) => client.post<Milestone>('/milestones', data).then((r) => r.data),
  update: (id: number, data: Partial<Milestone>) => client.put<Milestone>(`/milestones/${id}`, data).then((r) => r.data),
  remove: (id: number) => client.delete(`/milestones/${id}`),
};

// ---------- 荣誉 ----------
export const honorsApi = {
  list: () => client.get<import('@shared/types').Honor[]>('/honors').then((r) => r.data),
  create: (data: Partial<import('@shared/types').Honor>) => client.post('/honors', data).then((r) => r.data),
  update: (id: number, data: Partial<import('@shared/types').Honor>) => client.put(`/honors/${id}`, data).then((r) => r.data),
  remove: (id: number) => client.delete(`/honors/${id}`),
};

// ---------- 轮播图 ----------
export const bannersApi = {
  list: () => client.get<Banner[]>('/banners').then((r) => r.data),
  create: (data: Partial<Banner>) => client.post<Banner>('/banners', data).then((r) => r.data),
  update: (id: number, data: Partial<Banner>) => client.put<Banner>(`/banners/${id}`, data).then((r) => r.data),
  remove: (id: number, hard = false) => client.delete(`/banners/${id}`, { params: { hard } }),
};

// ---------- 站点设置 ----------
export const settingsApi = {
  get: () => client.get<(SiteSetting & { is_activate: boolean })[]>('/settings').then((r) => r.data),
  update: (settings: { key: string; value_zh: string | null; value_en: string | null }[]) =>
    client.put('/settings', { settings }),
};

// ---------- 账号 ----------
export interface AdminUserRow extends AdminUser {
  role_name: string | null;
  department_name: string | null;
}

export const usersApi = {
  list: (params: { page?: number; page_size?: number; q?: string } = {}) =>
    client.get<PageResult<AdminUserRow>>('/users', { params }).then((r) => r.data),
  create: (data: Partial<AdminUserRow> & { username: string; password: string; role_id: number }) =>
    client.post<AdminUserRow>('/users', data).then((r) => r.data),
  update: (id: number, data: Partial<AdminUserRow>) => client.put<AdminUserRow>(`/users/${id}`, data).then((r) => r.data),
  resetPassword: (id: number, password: string) => client.put(`/users/${id}/password`, { password }),
  remove: (id: number) => client.delete(`/users/${id}`),
};

// ---------- 仪表盘 ----------
export interface DashboardData {
  stats: {
    product_count: number;
    case_count: number;
    news_company: number;
    news_industry: number;
    job_count: number;
    booking_count: number;
    applicant_count: number;
    recent7_updates: number;
  };
  recent_bookings: { id: number; name: string; phone: string; btype: string; status: string; created_date: string }[];
  recent_applicants: { id: number; name: string; job_id: number; status: string; created_date: string }[];
}

export async function fetchDashboard(): Promise<DashboardData> {
  const r = await client.get<DashboardData>('/dashboard');
  return r.data;
}

export { uploadFile };
