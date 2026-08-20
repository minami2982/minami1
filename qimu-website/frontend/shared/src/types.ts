/**
 * 基础 TS 类型（对齐数据库设计文档 v1.2 数据字典）
 * 公共字段：id / is_activate / created_at(创建人ID) / created_date(创建时间) / updated_at(修改人ID) / updated_date(修改时间)
 */

import type {
  ApplicantStatus,
  BookingStatus,
  BookingType,
  JobStatus,
  JobType,
  NewsCategory,
  OnlineStatus,
  ProductStatus,
  Role,
} from './constants';

/** 全表统一公共字段 */
export interface BaseFields {
  id: number;
  is_activate: boolean;
  /** 创建人（管理员 ID，可空） */
  created_at: number | null;
  /** 创建时间 ISO */
  created_date: string;
  /** 修改人（管理员 ID，可空） */
  updated_at: number | null;
  /** 修改时间 ISO，可空 */
  updated_date: string | null;
}

/** 空间分类 */
export interface Category extends BaseFields {
  name_zh: string;
  name_en: string | null;
  slug: string | null;
  cover: string;
  img: string | null;
  sort_order: number;
  status: OnlineStatus;
}

/** 产品参数项 */
export interface ProductParam {
  k: string;
  v: string;
}

/** 产品 */
export interface Product extends BaseFields {
  category_id: number;
  series: string | null;
  product_no: string | null;
  name_zh: string;
  name_en: string | null;
  price: number | null;
  params: ProductParam[] | null;
  desc_zh: string | null;
  desc_en: string | null;
  cover_url: string | null;
  images: string[] | null;
  sort_order: number;
  status: ProductStatus;
  is_top: boolean;
}

/** 案例（物理表 case_item） */
export interface CaseItem extends BaseFields {
  title_zh: string;
  title_en: string | null;
  cover: string;
  img: string | null;
  summary_zh: string | null;
  summary_en: string | null;
  body_zh: string | null;
  body_en: string | null;
  cat: string | null;
  sort_order: number;
  status: OnlineStatus;
}

/** 新闻 */
export interface News extends BaseFields {
  category: NewsCategory;
  title_zh: string;
  title_en: string | null;
  cover_url: string | null;
  summary_zh: string | null;
  summary_en: string | null;
  body_zh: string | null;
  body_en: string | null;
  source: string | null;
  is_published: boolean;
  is_top: boolean;
  publish_time: string | null;
  end_time: string | null;
}

/** 招聘职位 */
export interface Job extends BaseFields {
  type: JobType;
  title_zh: string;
  title_en: string | null;
  dept: string | null;
  location: string | null;
  duty_zh: string | null;
  duty_en: string | null;
  req_zh: string | null;
  req_en: string | null;
  img: string | null;
  status: JobStatus;
  sort_order: number;
}

/** 应聘 */
export interface Applicant extends BaseFields {
  job_id: number;
  name: string;
  phone: string;
  email: string | null;
  resume_url: string | null;
  message: string | null;
  source: string | null;
  status: ApplicantStatus;
}

/** 在线预约 */
export interface Booking extends BaseFields {
  name: string;
  phone: string;
  email: string | null;
  btype: BookingType;
  expect_at: string | null;
  message: string | null;
  source: string | null;
  status: BookingStatus;
}

/** 通用页面板块 */
export interface PageBlock extends BaseFields {
  page: string;
  block_key: string;
  title_zh: string | null;
  title_en: string | null;
  content_zh: string | null;
  content_en: string | null;
  image: string | null;
  sort_order: number;
}

/** 发展历程节点 */
export interface Milestone extends BaseFields {
  year: number;
  title_zh: string | null;
  title_en: string | null;
  desc_zh: string | null;
  desc_en: string | null;
  img: string | null;
  sort_order: number;
}

/** 荣誉资质 */
export interface Honor extends BaseFields {
  name_zh: string | null;
  name_en: string | null;
  image: string | null;
  year: number | null;
  sort_order: number;
}

/** 首页轮播图 */
export interface Banner extends BaseFields {
  image: string | null;
  title_zh: string | null;
  title_en: string | null;
  sub_zh: string | null;
  sub_en: string | null;
  link: string | null;
  tone: string | null;
  sort_order: number;
  status: OnlineStatus;
  enabled: boolean;
}

/** 站点设置 */
export interface SiteSetting extends BaseFields {
  key: string;
  value_zh: string | null;
  value_en: string | null;
}

/** 部门 */
export interface Department extends BaseFields {
  name: string;
  parent_id: number | null;
}

/** 角色 */
export interface RoleEntity extends BaseFields {
  name: Role | string;
}

/** 后台账号 */
export interface AdminUser extends BaseFields {
  username: string;
  password_hash: string;
  name: string | null;
  nickname: string | null;
  phone: string | null;
  email: string | null;
  gender: string | null;
  position: string | null;
  department_id: number | null;
  role_id: number;
}

/** 分页响应 */
export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
