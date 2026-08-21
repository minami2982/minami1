/**
 * 数据获取 hooks（TanStack Query，技术文档 §6.2.3）
 */
import { useMutation, useQuery } from '@tanstack/react-query';
import client from './client';
import type {
  HomeData,
  Paged,
  PublicBanner,
  PublicBlock,
  PublicCaseDetail,
  PublicCaseListItem,
  PublicCategory,
  PublicHonor,
  PublicJobDetail,
  PublicJobListItem,
  PublicMilestone,
  PublicNewsDetail,
  PublicNewsListItem,
  PublicProductDetail,
  PublicProductListItem,
} from './types';

// ---------- 首页 ----------
export function useHome() {
  return useQuery({
    queryKey: ['home'],
    queryFn: async () => (await client.get<HomeData>('/home')).data,
  });
}

// ---------- 分类 ----------
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await client.get<PublicCategory[]>('/categories')).data,
  });
}

// ---------- 产品 ----------
export function useProducts(params: { categoryId?: number; q?: string; page: number; minPrice?: number; maxPrice?: number }) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: async () =>
      (
        await client.get<Paged<PublicProductListItem>>('/products', {
          params: {
            category_id: params.categoryId || undefined,
            q: params.q || undefined,
            min_price: params.minPrice,
            max_price: params.maxPrice,
            page: params.page,
            page_size: 12,
          },
        })
      ).data,
  });
}

export function useProduct(id: number | undefined) {
  return useQuery({
    queryKey: ['product', id],
    enabled: !!id,
    queryFn: async () => (await client.get<PublicProductDetail>(`/products/${id}`)).data,
  });
}

// ---------- 案例 ----------
export function useCases(page: number) {
  return useQuery({
    queryKey: ['cases', page],
    queryFn: async () => (await client.get<Paged<PublicCaseListItem>>('/cases', { params: { page, page_size: 6 } })).data,
  });
}

export function useCase(id: number | undefined) {
  return useQuery({
    queryKey: ['case', id],
    enabled: !!id,
    queryFn: async () => (await client.get<PublicCaseDetail>(`/cases/${id}`)).data,
  });
}

// ---------- 新闻 ----------
export function useNews(cat: 'company' | 'industry', page: number) {
  return useQuery({
    queryKey: ['news', cat, page],
    queryFn: async () =>
      (await client.get<Paged<PublicNewsListItem>>('/news', { params: { cat, page, page_size: 6 } })).data,
  });
}

export function useNewsDetail(id: number | undefined) {
  return useQuery({
    queryKey: ['news-detail', id],
    enabled: !!id,
    queryFn: async () => (await client.get<PublicNewsDetail>(`/news/${id}`)).data,
  });
}

// ---------- 招聘 ----------
export function useJobs(type: 'social' | 'campus', page: number) {
  return useQuery({
    queryKey: ['jobs', type, page],
    queryFn: async () =>
      (await client.get<Paged<PublicJobListItem>>('/jobs', { params: { type, page, page_size: 6 } })).data,
  });
}

export function useJob(id: number | undefined) {
  return useQuery({
    queryKey: ['job', id],
    enabled: !!id,
    queryFn: async () => (await client.get<PublicJobDetail>(`/jobs/${id}`)).data,
  });
}

// ---------- 提交 ----------
export function useApply(jobId: number | undefined) {
  return useMutation({
    mutationFn: async (form: FormData) => {
      const r = await client.post(`/jobs/${jobId}/apply`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return r.data as { id: number; message: string };
    },
  });
}

export function useBooking() {
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const r = await client.post('/booking', data);
      return r.data as { id: number; message: string };
    },
  });
}

// ---------- 客户反馈（联系页提交 → 后台反馈管理） ----------
export function useFeedback() {
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const r = await client.post('/feedback', data);
      return r.data as { id: number; message: string };
    },
  });
}

// ---------- 页面内容 ----------
export function usePageBlocks(key: 'about' | 'brand') {
  return useQuery({
    queryKey: ['blocks', key],
    queryFn: async () => (await client.get<PublicBlock[]>(`/pages/${key}`)).data,
  });
}

export function useMilestones() {
  return useQuery({
    queryKey: ['milestones'],
    queryFn: async () => (await client.get<PublicMilestone[]>('/milestones')).data,
  });
}

export function useHonors() {
  return useQuery({
    queryKey: ['honors'],
    queryFn: async () => (await client.get<PublicHonor[]>('/honors')).data,
  });
}

export function useBanners() {
  return useQuery({
    queryKey: ['banners'],
    queryFn: async () => (await client.get<PublicBanner[]>('/banners')).data,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await client.get<Record<string, string | null>>('/settings')).data,
  });
}
