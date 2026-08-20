/**
 * 产品详情（UIUX §4.3）：图集轮播 + 参数表 + 描述 + 相关推荐
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useProduct } from '../api';
import { sanitizeHtml } from '../utils/sanitize';

export default function ProductDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { data: p, isLoading, isError } = useProduct(id ? Number(id) : undefined);

  const [activeImg, setActiveImg] = useState(0);

  if (isLoading) {
    return <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 text-center text-muted">{t('common.loading')}</div>;
  }
  if (isError || !p) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="text-ink mb-6">{t('notFound.desc')}</p>
        <Link to="/products/center" className="text-walnut hover:underline">
          ← {t('common.backToList')}
        </Link>
      </div>
    );
  }

  const gallery = [p.cover_url, ...(p.images || [])].filter((x): x is string => !!x);
  const imgs = gallery.length > 0 ? gallery : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* 面包屑 */}
      <nav className="text-sm text-muted mb-6">
        <Link to="/" className="hover:text-walnut">{t('nav.home')}</Link>
        <span className="mx-2">/</span>
        <Link to="/products/center" className="hover:text-walnut">{t('nav.productsCenter')}</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{p.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-10">
        {/* 左：图集 */}
        <div>
          <div className="rounded-2xl overflow-hidden border border-line h-72 md:h-96 relative bg-white">
            {imgs.length > 0 ? (
              <img src={imgs[activeImg]} alt={p.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-walnut to-wood" role="img" aria-label={p.name} />
            )}
          </div>
          {imgs.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {imgs.map((src, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 focus-ring ${
                    i === activeImg ? 'border-walnut' : 'border-line'
                  }`}
                  aria-label={`图片 ${i + 1}`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 右：信息 */}
        <div>
          <div className="flex items-center gap-3">
            {p.category && <span className="text-xs text-muted">{p.category.name}</span>}
            {p.series && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-walnut/10 text-walnut">{p.series}</span>
            )}
          </div>
          <h1 className="mt-3 font-serif text-3xl text-walnut-dark">{p.name}</h1>
          {p.product_no && <p className="mt-2 text-sm text-muted">{t('products.no')}：{p.product_no}</p>}
          {/* 价格（后台可编辑；为空则不显示） */}
          {p.price != null && (
            <p className="mt-3 text-xl font-medium text-walnut">
              <span className="text-sm align-top">¥</span>
              {p.price.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          )}

          {p.params && p.params.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-medium text-ink">{t('products.params')}</h2>
              <div className="mt-3 border border-line rounded-lg overflow-hidden bg-white">
                {p.params.map((param, i) => (
                  <div
                    key={i}
                    className={`flex px-4 py-2.5 text-sm ${i % 2 === 0 ? 'bg-cream/50' : ''} ${i > 0 ? 'border-t border-line' : ''}`}
                  >
                    <span className="w-28 shrink-0 text-muted">{param.k}</span>
                    <span className="text-ink">{param.v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {p.desc && (
            <div className="mt-6">
              <h2 className="text-sm font-medium text-ink">{t('products.desc')}</h2>
              <div
                className="mt-3 text-sm text-ink leading-relaxed prose-sm"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(p.desc) }}
              />
            </div>
          )}

          <div className="mt-8 flex gap-3">
            <Link
              to="/about/booking"
              className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-md bg-walnut text-cream text-sm font-medium hover:bg-walnut-dark transition-colors"
            >
              {t('nav.booking')}
            </Link>
            <Link
              to="/about/contact"
              className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-md border border-walnut/40 text-walnut text-sm font-medium hover:bg-walnut/10 transition-colors"
            >
              {t('nav.contact')}
            </Link>
          </div>
        </div>
      </div>

      {/* 相关推荐（同系列，UIUX §4.3） */}
      {p.related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-xl text-walnut-dark">{t('products.related')}</h2>
          <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-5">
            {p.related.map((r) => (
              <Link key={r.id} to={`/products/center/${r.id}`} className="bg-white rounded-xl border border-line overflow-hidden card-hover">
                <div className="h-32 relative">
                  {r.cover_url ? (
                    <img src={r.cover_url} alt={r.name} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-walnut to-wood" role="img" aria-label={r.name} />
                  )}
                </div>
                <div className="p-3">
                  <div className="text-xs text-muted">{r.series}</div>
                  <div className="font-serif text-walnut-dark line-clamp-1">{r.name}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
