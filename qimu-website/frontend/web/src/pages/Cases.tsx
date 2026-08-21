/**
 * 案例列表 + 详情（UIUX §4.4）
 */
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCase, useCases } from '../api';
import { EmptyState, PageHeader, Pagination } from '../components/UI';
import { useState } from 'react';
import { sanitizeHtml } from '../utils/sanitize';

export function Cases() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useCases(page);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader title={t('cases.title')} subtitle={t('cases.subtitle')} />
      {isLoading ? (
        <div className="py-20 text-center text-muted">{t('common.loading')}</div>
      ) : data && data.items.length > 0 ? (
        <>
          <div className="grid md:grid-cols-3 gap-6">
            {data.items.map((c) => (
              <Link key={c.id} to={`/products/cases/${c.id}`} className="bg-white rounded-xl border border-line overflow-hidden card-hover">
                <div className="h-44 relative">
                  {c.img ? (
                    <img src={c.img} alt={c.title} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full" style={{ background: c.cover || '#6B4A35' }} role="img" aria-label={c.title} />
                  )}
                </div>
                <div className="p-5">
                  {c.cat && <span className="text-xs text-muted">{c.cat}</span>}
                  <h3 className="mt-1 font-serif text-lg text-walnut-dark line-clamp-1">{c.title}</h3>
                  {c.summary && <p className="mt-2 text-sm text-muted line-clamp-2">{c.summary}</p>}
                </div>
              </Link>
            ))}
          </div>
          <Pagination page={page} total={data.total} pageSize={6} onChange={setPage} />
        </>
      ) : (
        <EmptyState text={t('cases.empty')} className="py-20" />
      )}
    </div>
  );
}

export function CaseDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { data: c, isLoading, isError } = useCase(id ? Number(id) : undefined);

  if (isLoading) {
    return <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 text-center text-muted">{t('common.loading')}</div>;
  }
  if (isError || !c) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="text-ink mb-6">{t('notFound.desc')}</p>
        <Link to="/products/cases" className="text-walnut hover:underline">← {t('common.backToList')}</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <nav className="text-sm text-muted mb-6">
        <Link to="/" className="hover:text-walnut">{t('nav.home')}</Link>
        <span className="mx-2">/</span>
        <Link to="/products/cases" className="hover:text-walnut">{t('nav.cases')}</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{c.title}</span>
      </nav>

      {c.cat && <span className="text-xs text-muted">{c.cat}</span>}
      <h1 className="mt-2 font-serif text-3xl md:text-4xl text-walnut-dark">{c.title}</h1>

      <div className="mt-8 rounded-2xl overflow-hidden border border-line h-72 md:h-96 bg-white">
        {c.img ? (
          <img src={c.img} alt={c.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full" style={{ background: c.cover || '#6B4A35' }} role="img" aria-label={c.title} />
        )}
      </div>

      {c.summary && <p className="mt-8 text-ink leading-relaxed">{c.summary}</p>}
      {c.body && (
        <div
          className="mt-6 text-sm text-ink leading-relaxed"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(c.body) }}
        />
      )}
    </div>
  );
}
