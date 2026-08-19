/**
 * 新闻列表（双 Tab）+ 详情（UIUX §4.5）
 */
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useNews, useNewsDetail } from '../api';
import { EmptyState, PageHeader, Pagination } from '../components/UI';
import { sanitizeHtml } from '../utils/sanitize';

const TABS: { key: 'company' | 'industry'; label: string }[] = [
  { key: 'company', label: 'news.company' },
  { key: 'industry', label: 'news.industry' },
];

export function News() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const catParam = searchParams.get('cat');
  const [cat, setCat] = useState<'company' | 'industry'>(
    catParam === 'industry' ? 'industry' : 'company',
  );
  const [page, setPage] = useState(1);

  const { data, isLoading } = useNews(cat, page);

  const switchCat = (c: 'company' | 'industry') => {
    setCat(c);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    next.set('cat', c);
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader title={t('news.title')} />

      {/* 双 Tab（UIUX §4.5） */}
      <div className="flex justify-center gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => switchCat(tab.key)}
            className={`min-h-[44px] px-6 rounded-full text-sm transition-colors focus-ring ${
              cat === tab.key ? 'bg-walnut text-cream' : 'bg-white border border-line text-ink hover:border-walnut/40'
            }`}
          >
            {t(tab.label)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="py-20 text-center text-muted">{t('common.loading')}</div>
      ) : data && data.items.length > 0 ? (
        <>
          <div className="mt-8 grid md:grid-cols-2 gap-5">
            {data.items.map((n) => (
              <Link key={n.id} to={`/news/${n.id}`} className="bg-white rounded-xl border border-line p-6 card-hover flex gap-4">
                <div className="w-24 h-24 shrink-0 rounded-lg overflow-hidden">
                  {n.cover_url ? (
                    <img src={n.cover_url} alt={n.title} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-walnut to-wood" role="img" aria-label={n.title} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-muted">
                    {n.publish_time ? n.publish_time.slice(0, 10) : ''}
                  </div>
                  <h3 className="mt-1 font-serif text-lg text-walnut-dark line-clamp-1">{n.title}</h3>
                  {n.summary && <p className="mt-1.5 text-sm text-muted line-clamp-2">{n.summary}</p>}
                </div>
              </Link>
            ))}
          </div>
          <Pagination page={page} total={data.total} pageSize={10} onChange={setPage} />
        </>
      ) : (
        <EmptyState text={t('news.empty')} className="py-20" />
      )}
    </div>
  );
}

export function NewsDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { data: n, isLoading, isError } = useNewsDetail(id ? Number(id) : undefined);

  if (isLoading) {
    return <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center text-muted">{t('common.loading')}</div>;
  }
  if (isError || !n) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="text-ink mb-6">{t('notFound.desc')}</p>
        <Link to="/news" className="text-walnut hover:underline">← {t('common.backToList')}</Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="text-xs text-muted">
        {n.publish_time ? n.publish_time.slice(0, 10) : ''}
        {' · '}
        {n.category === 'company' ? t('news.company') : t('news.industry')}
        {n.source ? ` · ${t('news.source')}：${n.source}` : ''}
      </div>
      <h1 className="mt-3 font-serif text-3xl text-walnut-dark leading-tight">{n.title}</h1>

      {n.cover_url && (
        <div className="mt-8 rounded-2xl overflow-hidden border border-line h-64 md:h-80">
          <img src={n.cover_url} alt={n.title} className="w-full h-full object-cover" />
        </div>
      )}

      {n.body ? (
        <div
          className="mt-8 text-sm md:text-base text-ink leading-relaxed"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(n.body) }}
        />
      ) : (
        n.summary && <p className="mt-8 text-ink leading-relaxed">{n.summary}</p>
      )}
    </article>
  );
}
