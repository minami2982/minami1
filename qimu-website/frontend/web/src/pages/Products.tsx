/**
 * 产品中心（UIUX §4.3）：空间分类筛选 + 关键词搜索 + 分页
 */
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCategories, useProducts } from '../api';
import { EmptyState, PageHeader, Pagination } from '../components/UI';

export default function Products() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category');
  const [categoryId, setCategoryId] = useState<number | undefined>(
    categoryParam ? Number(categoryParam) : undefined,
  );
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const { data: categories } = useCategories();
  const { data, isLoading } = useProducts({ categoryId, q: q || undefined, page });

  const chips = useMemo(() => [{ id: undefined, name: t('common.all') }, ...(categories || [])], [categories, t]);

  const selectCategory = (id: number | undefined) => {
    setCategoryId(id);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (id) next.set('category', String(id));
    else next.delete('category');
    setSearchParams(next);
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
