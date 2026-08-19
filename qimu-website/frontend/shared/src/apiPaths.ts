/**
 * API 路径常量（对齐 PRD 附录 A 与开发技术文档第五章）
 * 公开接口（前台）与管理接口（后台）统一在此维护
 */

export const API_PREFIX = '/api';

export const api = {
  // 认证
  login: `${API_PREFIX}/admin/login`,
  refresh: `${API_PREFIX}/admin/refresh`,
  logout: `${API_PREFIX}/admin/logout`,
  me: `${API_PREFIX}/admin/me`,

  // 公开接口
  home: `${API_PREFIX}/home`,
  categories: `${API_PREFIX}/categories`,
  products: `${API_PREFIX}/products`,
  productDetail: (id: number) => `${API_PREFIX}/products/${id}`,
  cases: `${API_PREFIX}/cases`,
  caseDetail: (id: number) => `${API_PREFIX}/cases/${id}`,
  news: `${API_PREFIX}/news`,
  newsDetail: (id: number) => `${API_PREFIX}/news/${id}`,
  jobs: `${API_PREFIX}/jobs`,
  jobDetail: (id: number) => `${API_PREFIX}/jobs/${id}`,
  apply: (jobId: number) => `${API_PREFIX}/jobs/${jobId}/apply`,
  booking: `${API_PREFIX}/booking`,
  pageBlocks: `${API_PREFIX}/pages`,
  milestones: `${API_PREFIX}/milestones`,
  honors: `${API_PREFIX}/honors`,
  banners: `${API_PREFIX}/banners`,
  settings: `${API_PREFIX}/settings`,

  // 管理接口
  admin: {
    dashboard: `${API_PREFIX}/admin/dashboard`,
    categories: `${API_PREFIX}/admin/categories`,
    category: (id: number) => `${API_PREFIX}/admin/categories/${id}`,
    products: `${API_PREFIX}/admin/products`,
    product: (id: number) => `${API_PREFIX}/admin/products/${id}`,
    cases: `${API_PREFIX}/admin/cases`,
    case: (id: number) => `${API_PREFIX}/admin/cases/${id}`,
    news: `${API_PREFIX}/admin/news`,
    newsItem: (id: number) => `${API_PREFIX}/admin/news/${id}`,
    jobs: `${API_PREFIX}/admin/jobs`,
    job: (id: number) => `${API_PREFIX}/admin/jobs/${id}`,
    applicants: `${API_PREFIX}/admin/applicants`,
    applicant: (id: number) => `${API_PREFIX}/admin/applicants/${id}`,
    bookings: `${API_PREFIX}/admin/bookings`,
    booking: (id: number) => `${API_PREFIX}/admin/bookings/${id}`,
    pages: `${API_PREFIX}/admin/pages`,
    milestones: `${API_PREFIX}/admin/milestones`,
    milestone: (id: number) => `${API_PREFIX}/admin/milestones/${id}`,
    honors: `${API_PREFIX}/admin/honors`,
    honor: (id: number) => `${API_PREFIX}/admin/honors/${id}`,
    banners: `${API_PREFIX}/admin/banners`,
    banner: (id: number) => `${API_PREFIX}/admin/banners/${id}`,
    settings: `${API_PREFIX}/admin/settings`,
    users: `${API_PREFIX}/admin/users`,
    user: (id: number) => `${API_PREFIX}/admin/users/${id}`,
    roles: `${API_PREFIX}/admin/roles`,
    uploadImage: `${API_PREFIX}/admin/upload/image`,
    uploadResume: `${API_PREFIX}/admin/upload/resume`,
  },
} as const;
