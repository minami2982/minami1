/**
 * 招聘列表（双 Tab）+ 职位详情（投递表单）（UIUX §4.6）
 */
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApply, useJob, useJobs } from '../api';
import { EmptyState, PageHeader, Pagination } from '../components/UI';
import { sanitizeHtml } from '../utils/sanitize';

const TABS: { key: 'social' | 'campus'; label: string }[] = [
  { key: 'social', label: 'recruit.social' },
  { key: 'campus', label: 'recruit.campus' },
];

export function Recruit() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const typeParam = searchParams.get('type');
  const [type, setType] = useState<'social' | 'campus'>(typeParam === 'campus' ? 'campus' : 'social');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useJobs(type, page);

  const switchType = (tp: 'social' | 'campus') => {
    setType(tp);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    next.set('type', tp);
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader title={t('recruit.title')} />

      <div className="flex justify-center gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => switchType(tab.key)}
            className={`min-h-[44px] px-6 rounded-full text-sm transition-colors focus-ring ${
              type === tab.key ? 'bg-walnut text-cream' : 'bg-white border border-line text-ink hover:border-walnut/40'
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
            {data.items.map((j) => (
              <div key={j.id} className="bg-white rounded-xl border border-line p-6 card-hover">
                <h3 className="font-serif text-lg text-walnut-dark">{j.title}</h3>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                  {j.dept && <span>{t('recruit.dept')}：{j.dept}</span>}
                  {j.location && <span>{t('recruit.location')}：{j.location}</span>}
                  <span>{j.created_date ? j.created_date.slice(0, 10) : ''}</span>
                </div>
                <Link
                  to={`/recruit/${j.id}`}
                  className="inline-flex items-center mt-4 text-sm text-walnut hover:underline"
                >
                  {t('common.viewDetail')} →
                </Link>
              </div>
            ))}
          </div>
          <Pagination page={page} total={data.total} pageSize={10} onChange={setPage} />
        </>
      ) : (
        <EmptyState text={t('recruit.empty')} className="py-20" />
      )}
    </div>
  );
}

// ---------- 职位详情 + 投递表单 ----------
export function JobDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const jobId = id ? Number(id) : undefined;
  const { data: job, isLoading, isError } = useJob(jobId);
  const apply = useApply(jobId);
  const [showForm, setShowForm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [err, setErr] = useState('');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    message: '',
    source: (t('recruit.sourceOptions', { returnObjects: true }) as unknown as string[])[0],
  });
  const [resume, setResume] = useState<File | null>(null);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!form.name.trim() || !form.phone.trim()) {
      setErr(`${t('recruit.name')} / ${t('recruit.phone')} ${t('recruit.required')}`);
      return;
    }
    const fd = new FormData();
    fd.append('name', form.name);
    fd.append('phone', form.phone);
    fd.append('email', form.email);
    fd.append('message', form.message);
    fd.append('source', form.source);
    if (resume) fd.append('resume', resume);
    try {
      await apply.mutateAsync(fd);
      setSuccess(true);
    } catch (ex) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setErr((ex as any)?.response?.data?.message || t('common.loading'));
    }
  };

  if (isLoading) {
    return <div className="max-w-4xl mx-auto px-4 sm:px-6 py-24 text-center text-muted">{t('common.loading')}</div>;
  }
  if (isError || !job) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-24 text-center">
        <p className="text-ink mb-6">{t('notFound.desc')}</p>
        <Link to="/recruit" className="text-walnut hover:underline">← {t('common.backToList')}</Link>
      </div>
    );
  }

  const inputCls = 'w-full rounded-md border border-line px-4 py-2.5 min-h-[44px] bg-white focus:outline-none focus:ring-2 focus:ring-walnut/40';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <nav className="text-sm text-muted mb-6">
        <Link to="/" className="hover:text-walnut">{t('nav.home')}</Link>
        <span className="mx-2">/</span>
        <Link to="/recruit" className="hover:text-walnut">{t('nav.recruit')}</Link>
        <span className="mx-2">/</span>
        <span className="text-ink">{job.title}</span>
      </nav>

      <h1 className="font-serif text-3xl text-walnut-dark">{job.title}</h1>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {job.dept && <span>{t('recruit.dept')}：{job.dept}</span>}
        {job.location && <span>{t('recruit.location')}：{job.location}</span>}
      </div>

      {job.img && (
        <div className="mt-6 rounded-xl overflow-hidden h-56 border border-line">
          <img src={job.img} alt={job.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="mt-8 grid md:grid-cols-2 gap-6">
        {job.duty && (
          <section>
            <h2 className="font-serif text-lg text-walnut-dark">{t('recruit.duty')}</h2>
            <div className="mt-3 text-sm text-ink leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(job.duty) }} />
          </section>
        )}
        {job.req && (
          <section>
            <h2 className="font-serif text-lg text-walnut-dark">{t('recruit.requirement')}</h2>
            <div className="mt-3 text-sm text-ink leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(job.req) }} />
          </section>
        )}
      </div>

      {/* 投递按钮 */}
      <div className="mt-10">
        {success ? (
          <div className="rounded-xl bg-walnut/10 border border-walnut/30 text-walnut px-6 py-4">
            {t('recruit.applySuccess')}
          </div>
        ) : (
          <>
            <button
              onClick={() => setShowForm(!showForm)}
              className="min-h-[44px] px-8 rounded-md bg-walnut text-cream text-sm font-medium hover:bg-walnut-dark transition-colors"
            >
              {t('common.applyNow')}
            </button>

            {showForm && (
              <form onSubmit={submit} className="mt-6 bg-white rounded-xl border border-line p-6 space-y-4 max-w-xl">
                <h3 className="font-serif text-lg text-walnut-dark">{t('recruit.applyTitle')}</h3>
                <div>
                  <label className="text-sm text-muted">{t('recruit.name')} *</label>
                  <input value={form.name} onChange={set('name')} className={inputCls} />
                </div>
                <div>
                  <label className="text-sm text-muted">{t('recruit.phone')} *</label>
                  <input value={form.phone} onChange={set('phone')} className={inputCls} />
                </div>
                <div>
                  <label className="text-sm text-muted">{t('recruit.email')}</label>
                  <input type="email" value={form.email} onChange={set('email')} className={inputCls} />
                </div>
                <div>
                  <label className="text-sm text-muted">{t('recruit.resume')}</label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => setResume(e.target.files?.[0] || null)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-sm text-muted">{t('recruit.source')}</label>
                  <select value={form.source} onChange={set('source')} className={inputCls}>
                    {(t('recruit.sourceOptions', { returnObjects: true }) as string[]).map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-muted">{t('recruit.message')}</label>
                  <textarea rows={3} value={form.message} onChange={set('message')} className={inputCls} />
                </div>
                {err && <p className="text-sm text-danger">{err}</p>}
                <button
                  type="submit"
                  disabled={apply.isPending}
                  className="min-h-[44px] px-8 rounded-md bg-walnut text-cream text-sm font-medium hover:bg-walnut-dark disabled:opacity-50"
                >
                  {apply.isPending ? t('common.loading') : t('common.submit')}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
