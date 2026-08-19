/**
 * 枚举常量（依据数据库设计文档 v1.2 附录 A）
 */

/** 全表通用：启用/禁用 */
export const ACTIVATE = {
  TRUE: true,
  FALSE: false,
} as const;

/** 可见态：category / case_item / banner */
export const ONLINE_STATUS = {
  ONLINE: 'online',
  OFFLINE: 'offline',
} as const;
export type OnlineStatus = (typeof ONLINE_STATUS)[keyof typeof ONLINE_STATUS];

/** 产品状态（三态） */
export const PRODUCT_STATUS = {
  ONLINE: 'online', // 上架
  OFFLINE: 'offline', // 下架
  DRAFT: 'draft', // 草稿
} as const;
export type ProductStatus = (typeof PRODUCT_STATUS)[keyof typeof PRODUCT_STATUS];

/** 新闻分类 */
export const NEWS_CATEGORY = {
  COMPANY: 'company', // 企业新闻
  INDUSTRY: 'industry', // 行业资讯
} as const;
export type NewsCategory = (typeof NEWS_CATEGORY)[keyof typeof NEWS_CATEGORY];

/** 职位类型 */
export const JOB_TYPE = {
  SOCIAL: 'social', // 社会招聘
  CAMPUS: 'campus', // 校园招聘
} as const;
export type JobType = (typeof JOB_TYPE)[keyof typeof JOB_TYPE];

/** 职位状态 */
export const JOB_STATUS = {
  RECRUITING: 'recruiting', // 招聘中
  OFFLINE: 'offline', // 已下线
} as const;
export type JobStatus = (typeof JOB_STATUS)[keyof typeof JOB_STATUS];

/** 应聘状态（4 态） */
export const APPLICANT_STATUS = {
  PENDING: 'pending', // 待处理
  CONTACTED: 'contacted', // 已联系
  HIRED: 'hired', // 已入职
  REJECTED: 'rejected', // 不合适
} as const;
export type ApplicantStatus = (typeof APPLICANT_STATUS)[keyof typeof APPLICANT_STATUS];

/** 预约类型 */
export const BOOKING_TYPE = {
  VISIT: 'visit', // 到店体验
  CONSULT: 'consult', // 方案咨询
  COOPERATE: 'cooperate', // 合作洽谈
} as const;
export type BookingType = (typeof BOOKING_TYPE)[keyof typeof BOOKING_TYPE];

/** 预约状态（4 态） */
export const BOOKING_STATUS = {
  PENDING: 'pending', // 待跟进
  FOLLOWED: 'followed', // 已跟进
  CONVERTED: 'converted', // 已转化
  INVALID: 'invalid', // 无效
} as const;
export type BookingStatus = (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];

/** 后台角色 */
export const ROLE = {
  SUPER_ADMIN: 'super_admin',
  EDITOR: 'editor',
  HR: 'hr',
} as const;
export type Role = (typeof ROLE)[keyof typeof ROLE];

/** 性别 */
export const GENDER = {
  MALE: 'male',
  FEMALE: 'female',
  UNKNOWN: 'unknown',
} as const;
export type Gender = (typeof GENDER)[keyof typeof GENDER];

/** 语言 */
export const LANG = {
  ZH: 'zh',
  EN: 'en',
} as const;
export type Lang = (typeof LANG)[keyof typeof LANG];

/** 产品图片数量上限 */
export const PRODUCT_IMAGES_LIMIT = 9;

/** 图片上传限制 */
export const UPLOAD_LIMITS = {
  IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  IMAGE_MAX_MB: 2,
  RESUME_TYPES: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  RESUME_MAX_MB: 10,
} as const;
