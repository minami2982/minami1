/**
 * 产品中心（UIUX §4.3）：空间分类筛选 + 价格区间筛选 + 关键词搜索 + 分页
 */
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCategories, useProducts } from '../api';
import { EmptyState, PageHeader, Pagination } from '../components/UI';

/** 价格筛选区间（家具类合理档位）。min/max 为 undefined 表示该侧不设限；key='all' 表示不限 */
const PRICE_RANGES: { key: string; min?: number; max?: number; label: string }[] = [
  { key: 'all', min: undefined, max: undefined, label: '__ALL__' },
  { key: 'r1', min: 0, max: 1000, label: '¥0–1,000' },
  { key: 'r2', min: 1000, max: 3000, label: '¥1,000–3,000' },
  { key: 'r3', min: 3000, max: 8000, label: '¥3,000–8,000' },
  { key: 'r4', min: 8000, max: undefined, label: '¥8,000+' },
];

export default function Products() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category');
  const [categoryId, setCategoryId] = useState<number | undefined>(
    categoryParam ? Number(categoryParam) : undefined,
  );
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  // 价格区间筛选：当前选中的区间 key（默认不限）
  const [priceKey, setPriceKey] = useState('all');

  const { data: categories } = useCategories();
  // 根据选中的价格区间换算 min/max 传给 API（undefined 表示不限制该侧）
  const activeRange = PRICE_RANGES.find((r) => r.key === priceKey) || PRICE_RANGES[0];
  const { data, isLoading } = useProducts({
    categoryId,
    q: q || undefined,
    page,
    minPrice: activeRange.min,
    maxPrice: activeRange.max,
  });

  const chips = useMemo(() => [{ id: undefined, name: t('common.all') }, ...(categories || [])], [categories, t]);

  const selectCategory = (id: number | undefined) => {
    setCategoryId(id);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (id) next.set('category', String(id));
    else next.delete('category');
    setSearchParams(next);
  };

  // 价格区间筛选：切换区间后重置页码
  const selectPriceRange = (key: string) => {
    setPriceKey(key);
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader title={t('products.title')} subtitle={t('products.subtitle')} />

      {/* 筛选行 */}
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <button
              key={c.id ?? 'all'}
              onClick={() => selectCategory(c.id)}
              className={`min-h-[44px] px-5 rounded-full text-sm transition-colors focus-ring ${
                categoryId === c.id ? 'bg-walnut text-cream' : 'bg-white border border-line text-ink hover:border-walnut/40'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder={t('products.searchPlaceholder')}
          className="md:ml-auto md:w-80 rounded-md border border-line px-4 py-2.5 min-h-[44px] bg-white focus:outline-none focus:ring-2 focus:ring-walnut/40"
        />
      </div>

      {/* 价格筛选行 */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <span className="text-sm text-muted shrink-0">{t('products.priceFilter')}</span>
        <div className="flex flex-wrap gap-2">
          {PRICE_RANGES.map((r) => {
            const isActive = priceKey === r.key;
            const label = r.key === 'all' ? t('products.priceAll') : r.label;
            return (
              <button
                key={r.key}
                onClick={() => selectPriceRange(r.key)}
                aria-pressed={isActive}
                className={`min-h-[40px] px-4 rounded-full text-sm transition-colors focus-ring ${
                  isActive ? 'bg-walnut text-cream' : 'bg-white border border-line text-ink hover:border-walnut/40'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 产品网格 */}
      {isLoading ? (
        <div className="py-20 text-center text-muted">{t('common.loading')}</div>
      ) : data && data.items.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {data.items.map((p) => (
            <Link key={p.id} to={`/products/center/${p.id}`} className="bg-white rounded-xl border border-line overflow-hidden card-hover">
              <div className="h-44 relative" role="img" aria-label={p.name}>
                {p.cover_url ? (
                  <img src={p.cover_url} alt={p.name} loading="lazy" className="w-full h-full object-cover" />
                ) : p.images && p.images.length > 0 ? (
                  <img src={p.images[0]} alt={p.name} loading="lazy" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-walnut to-wood" />
                )}
              </div>
              <div className="p-4">
                {p.series && <span className="text-xs text-muted">{p.series}</span>}
                <h3 className="mt-1 font-serif text-lg text-walnut-dark line-clamp-1">{p.name}</h3>
                {p.product_no && <p className="mt-1 text-xs text-muted">{p.product_no}</p>}
                {/* 价格（后台可编辑；为空则不显示） */}
                {p.price != null && (
                  <p className="mt-1.5 font-medium text-walnut">
                    <span className="text-xs align-top">¥</span>
                    {p.price.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState text={t('products.empty')} className="py-20" />
      )}

      {data && <Pagination page={page} total={data.total} pageSize={12} onChange={setPage} />}
    </div>
  );
}
