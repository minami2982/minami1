/**
 * 公开接口响应类型（与后端 schemas/content.py 公开响应对齐）
 */
export interface PublicCategory {
  id: number;
  name: string;
  slug: string | null;
  cover: string;
  img: string | null;
}

export interface PublicProductListItem {
  id: number;
  name: string;
  cover_url: string | null;
  images: string[] | null;
  series: string | null;
  product_no: string | null;
  category_name: string | null;
  summary: string | null;
  price: number | null;
  is_top: boolean;
}

export interface PublicProductDetail {
  id: number;
  name: string;
  category: { id: number; name: string } | null;
  series: string | null;
  product_no: string | null;
  cover_url: string | null;
  images: string[] | null;
  params: { k: string; v: string }[] | null;
  desc: string | null;
  price: number | null;
  is_top: boolean;
  related: { id: number; name: string; cover_url: string | null; series: string | null }[];
}

export interface PublicCaseListItem {
  id: number;
  title: string;
  img: string | null;
  cover: string;
  summary: string | null;
  cat: string | null;
}

export interface PublicCaseDetail extends PublicCaseListItem {
  body: string | null;
}

export interface PublicNewsListItem {
  id: number;
  category: 'company' | 'industry';
  title: string;
  cover_url: string | null;
  summary: string | null;
  publish_time: string | null;
  is_top: boolean;
}

export interface PublicNewsDetail extends PublicNewsListItem {
  source: string | null;
  body: string | null;
}

export interface PublicJobListItem {
  id: number;
  title: string;
  dept: string | null;
  location: string | null;
  created_date: string;
}

export interface PublicJobDetail extends PublicJobListItem {
  duty: string | null;
  req: string | null;
  img: string | null;
}

export interface PublicBlock {
  block_key: string;
  title: string | null;
  content: string | null;
  image: string | null;
}

export interface PublicMilestone {
  id: number;
  year: number;
  title: string | null;
  desc: string | null;
  img: string | null;
}

export interface PublicHonor {
  id: number;
  name: string | null;
  image: string | null;
  year: number | null;
}

export interface PublicBanner {
  id: number;
  title: string | null;
  sub: string | null;
  link: string | null;
  image: string | null;
  tone: string | null;
}

export interface HomeData {
  banners: PublicBanner[];
  stats: { label: string | null; value: string | null }[];
  advantages: { title: string | null; desc: string | null }[];
  categories: PublicCategory[];
  cases: PublicCaseListItem[];
  news: { id: number; title: string; publish_time: string | null; summary: string | null; category: string }[];
  settings: Record<string, string | null>;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
