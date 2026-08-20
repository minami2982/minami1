/**
 * 关于我们 5 子页（UIUX §4.7）：
 * 关于栖木 / 发展历程（桌面横线·移动竖线时间轴）/ 品牌介绍（荣誉墙）/ 在线预约 / 联系我们
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHonors, useMilestones, usePageBlocks, useBooking, useFeedback, useSettings } from '../api';
import { EmptyState, PageHeader } from '../components/UI';
import { sanitizeHtml } from '../utils/sanitize';

// ---------- 关于栖木 ----------
export function AboutQimu() {
  const { t } = useTranslation();
  const { data: blocks, isLoading } = usePageBlocks('about');
  const intro = blocks?.find((b) => b.block_key === 'company_intro');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader title={t('about.title')} />
      {isLoading ? (
        <div className="py-20 text-center text-muted">{t('common.loading')}</div>
      ) : (
        <div className="max-w-3xl mx-auto">
          {intro?.title && <h2 className="font-serif text-2xl text-walnut-dark">{intro.title}</h2>}
          {intro?.image && (
            <div className="mt-6 rounded-2xl overflow-hidden h-64 border border-line">
              <img src={intro.image} alt={intro.title || ''} className="w-full h-full object-cover" />
            </div>
          )}
          {intro?.content ? (
            <div className="mt-6 text-sm md:text-base text-ink leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(intro.content) }} />
          ) : (
            <EmptyState className="py-12" />
          )}
        </div>
      )}
    </div>
  );
}

// ---------- 发展历程（时间轴） ----------
export function History() {
  const { t } = useTranslation();
  const { data: milestones, isLoading } = useMilestones();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader title={t('about.historyTitle')} />
      {isLoading ? (
        <div className="py-20 text-center text-muted">{t('common.loading')}</div>
      ) : milestones && milestones.length > 0 ? (
        <div className="max-w-5xl mx-auto pb-10">
          {/* 桌面：顶部横线（UIUX §4.7 L519-524） */}
          <div className="hidden md:block relative">
            <div className="h-0.5 bg-line absolute top-6 left-0 right-0" />
            <div className="relative grid md:grid-cols-4 gap-8">
              {milestones.map((m) => (
                <div key={m.id} className="text-center">
                  <div className="w-12 h-12 mx-auto rounded-full bg-walnut text-cream flex items-center justify-center font-serif text-lg relative z-10">
                    {String(m.year).slice(2)}
                  </div>
                  <div className="mt-4 font-serif text-walnut text-2xl">{m.year}</div>
                  {m.title && <div className="mt-1 font-medium text-ink">{m.title}</div>}
                  {m.desc && <p className="mt-2 text-sm text-muted leading-relaxed">{m.desc}</p>}
                </div>
              ))}
            </div>
          </div>
          {/* 移动：左侧竖线（L521-525） */}
          <div className="md:hidden relative pl-10">
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-line" />
            <div className="space-y-8">
              {milestones.map((m) => (
                <div key={m.id} className="relative">
                  <div className="absolute -left-[22px] top-1 w-3 h-3 rounded-full bg-walnut" />
                  <div className="font-serif text-walnut text-xl">{m.year}</div>
                  {m.title && <div className="font-medium text-ink">{m.title}</div>}
                  {m.desc && <p className="mt-1 text-sm text-muted">{m.desc}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <EmptyState className="py-20" />
      )}
    </div>
  );
}

// ---------- 品牌介绍（荣誉墙） ----------
export function Brand() {
  const { t } = useTranslation();
  const { data: blocks } = usePageBlocks('brand');
  const { data: honors } = useHonors();
  const philosophy = blocks?.find((b) => b.block_key === 'philosophy');
  const culture = blocks?.find((b) => b.block_key === 'culture');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader title={t('about.brandTitle')} />

      {/* 理念卡 */}
      {philosophy && (philosophy.title || philosophy.content) && (
        <div className="max-w-3xl mx-auto bg-white rounded-xl border border-line p-8 text-center">
          {philosophy.title && <h2 className="font-serif text-2xl text-walnut-dark">{philosophy.title}</h2>}
          {philosophy.content && (
            <div className="mt-4 text-sm md:text-base text-ink leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(philosophy.content) }} />
          )}
        </div>
      )}

      {/* 荣誉墙（UIUX §4.7 L539） */}
      {honors && honors.length > 0 && (
        <section className="mt-14">
          <h2 className="font-serif text-2xl text-walnut-dark text-center">{t('about.honors')}</h2>
          <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {honors.map((h) => (
              <div key={h.id} className="bg-white rounded-xl border border-line overflow-hidden card-hover">
                <div className="aspect-square relative">
                  {h.image ? (
                    <img src={h.image} alt={h.name || ''} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-wood to-walnut flex items-center justify-center text-cream font-serif text-4xl">
                      {h.year ? String(h.year) : '栖'}
                    </div>
                  )}
                </div>
                <div className="p-4 text-center">
                  <div className="font-serif text-walnut-dark">{h.name}</div>
                  {h.year && <div className="mt-1 text-xs text-muted">{h.year}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 企业文化 */}
      {culture && (culture.title || culture.content) && (
        <section className="mt-14 max-w-3xl mx-auto">
          <h2 className="font-serif text-2xl text-walnut-dark text-center">{culture.title}</h2>
          {culture.content && (
            <div className="mt-4 bg-white rounded-xl border border-line p-8 text-sm text-ink leading-relaxed" dangerouslySetInnerHTML={{ __html: sanitizeHtml(culture.content) }} />
          )}
        </section>
      )}
    </div>
  );
}

// ---------- 在线预约 ----------
export function Booking() {
  const { t } = useTranslation();
  const booking = useBooking();
  const [success, setSuccess] = useState(false);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    btype: 'visit',
    expect_at: '',
    message: '',
    source: (t('about.sourceOptions', { returnObjects: true }) as string[])[0],
  });
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!form.name.trim() || !form.phone.trim()) {
      setErr(`${t('about.name')} / ${t('about.phone')} ${t('recruit.required')}`);
      return;
    }
    try {
      await booking.mutateAsync({
        name: form.name,
        phone: form.phone,
        email: form.email,
        btype: form.btype,
        expect_at: form.expect_at ? new Date(form.expect_at).toISOString() : null,
        message: form.message,
        source: form.source,
      });
      setSuccess(true);
    } catch (ex) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setErr((ex as any)?.response?.data?.message || t('common.loading'));
    }
  };

  const inputCls = 'w-full rounded-md border border-line px-4 py-2.5 min-h-[44px] bg-white focus:outline-none focus:ring-2 focus:ring-walnut/40';
  const btypes = t('about.btypeOptions', { returnObjects: true }) as string[];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader title={t('about.bookingTitle')} subtitle={t('about.bookingSubtitle')} />
      <div className="max-w-xl mx-auto pb-10">
        {success ? (
          <div className="rounded-xl bg-walnut/10 border border-walnut/30 text-walnut px-6 py-5 text-center">
            {t('about.bookingSuccess')}
          </div>
        ) : (
          <form onSubmit={submit} className="bg-white rounded-xl border border-line p-6 space-y-4">
            <div>
              <label className="text-sm text-muted">{t('about.name')} *</label>
              <input value={form.name} onChange={set('name')} className={inputCls} />
            </div>
            <div>
              <label className="text-sm text-muted">{t('about.phone')} *</label>
              <input value={form.phone} onChange={set('phone')} className={inputCls} />
            </div>
            <div>
              <label className="text-sm text-muted">{t('about.email')}</label>
              <input type="email" value={form.email} onChange={set('email')} className={inputCls} />
            </div>
            <div>
              <label className="text-sm text-muted">{t('about.btype')} *</label>
              <select value={form.btype} onChange={set('btype')} className={inputCls}>
                <option value="visit">{btypes[0]}</option>
                <option value="consult">{btypes[1]}</option>
                <option value="cooperate">{btypes[2]}</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-muted">{t('about.expectAt')}</label>
              <input type="datetime-local" value={form.expect_at} onChange={set('expect_at')} className={inputCls} />
            </div>
            <div>
              <label className="text-sm text-muted">{t('about.source')}</label>
              <select value={form.source} onChange={set('source')} className={inputCls}>
                {(t('about.sourceOptions', { returnObjects: true }) as string[]).map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm text-muted">{t('about.message')}</label>
              <textarea rows={3} value={form.message} onChange={set('message')} className={inputCls} />
            </div>
            {err && <p className="text-sm text-danger">{err}</p>}
            <button
              type="submit"
              disabled={booking.isPending}
              className="min-h-[44px] px-8 rounded-md bg-walnut text-cream text-sm font-medium hover:bg-walnut-dark disabled:opacity-50"
            >
              {booking.isPending ? t('common.loading') : t('common.submit')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// ---------- 联系我们 ----------
export function Contact() {
  const { t } = useTranslation();
  const { data: settings } = useSettings();
  const s = settings || {};
  const feedback = useFeedback();
  const [fbSuccess, setFbSuccess] = useState(false);
  const [fbErr, setFbErr] = useState('');
  const [fbForm, setFbForm] = useState({
    name: '',
    contact: '',
    category: 'product',
    content: '',
  });
  const fbSet = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setFbForm((f) => ({ ...f, [k]: e.target.value }));

  // 客户反馈提交：写入 feedback 表，后台「反馈管理」实时可见
  const fbSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbErr('');
    if (!fbForm.name.trim() || !fbForm.contact.trim() || !fbForm.content.trim()) {
      setFbErr(t('recruit.required'));
      return;
    }
    try {
      await feedback.mutateAsync({
        name: fbForm.name,
        contact: fbForm.contact,
        category: fbForm.category,
        content: fbForm.content,
        source: 'contact-page',
      });
      setFbSuccess(true);
    } catch (ex) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setFbErr((ex as any)?.response?.data?.message || t('common.empty'));
    }
  };

  const items = [
    { label: t('about.address'), value: s.address },
    { label: t('about.phoneLabel'), value: s.phone },
    { label: t('about.emailLabel'), value: s.email },
    { label: t('about.businessHours'), value: s.business_hours },
  ];

  const inputCls = 'w-full rounded-md border border-line px-4 py-2.5 min-h-[44px] bg-white focus:outline-none focus:ring-2 focus:ring-walnut/40';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      <PageHeader title={t('about.contactTitle')} />
      <div className="max-w-4xl mx-auto pb-10 grid md:grid-cols-2 gap-5">
        {items.map((it) => (
          <div key={it.label} className="bg-white rounded-xl border border-line p-6 card-hover">
            <div className="text-xs text-muted uppercase tracking-wide">{it.label}</div>
            <div className="mt-2 text-ink">{it.value || '—'}</div>
          </div>
        ))}
      </div>

      {/* 客户反馈表单（提交后后台反馈管理可见） */}
      <div className="max-w-4xl mx-auto pb-12">
        <div className="rounded-2xl border border-line bg-white p-6 md:p-8">
          <h2 className="font-serif text-2xl text-walnut-dark">{t('about.feedbackTitle')}</h2>
          <p className="mt-1 text-sm text-muted">{t('about.feedbackSubtitle')}</p>
          {fbSuccess ? (
            <div className="mt-6 rounded-xl bg-walnut/10 border border-walnut/30 text-walnut px-6 py-5 text-center">
              {t('about.feedbackSuccess')}
            </div>
          ) : (
            <form onSubmit={fbSubmit} className="mt-6 grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-muted">{t('about.feedbackName')} *</label>
                <input value={fbForm.name} onChange={fbSet('name')} className={inputCls} />
              </div>
              <div>
                <label className="text-sm text-muted">{t('about.feedbackContact')} *</label>
                <input value={fbForm.contact} onChange={fbSet('contact')} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm text-muted">{t('about.feedbackCategory')}</label>
                <select value={fbForm.category} onChange={fbSet('category')} className={inputCls}>
                  {(t('about.feedbackCategories', { returnObjects: true }) as string[]).map((c, i) => (
                    <option key={c} value={['product', 'service', 'cooperate', 'general'][i]}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm text-muted">{t('about.feedbackContent')} *</label>
                <textarea rows={4} value={fbForm.content} onChange={fbSet('content')} className={inputCls} />
              </div>
              {fbErr && <p className="sm:col-span-2 text-sm text-danger">{fbErr}</p>}
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={feedback.isPending}
                  className="min-h-[44px] px-8 rounded-md bg-walnut text-cream text-sm font-medium hover:bg-walnut-dark disabled:opacity-50"
                >
                  {feedback.isPending ? t('common.loading') : t('common.submit')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* 地图占位（无 Key 降级静态块+文字，UIUX §4.7 L574） */}
      <div className="max-w-4xl mx-auto pb-12 rounded-2xl overflow-hidden border border-line relative h-64">
        <div className="absolute inset-0 bg-gradient-to-br from-wood/30 to-walnut/30 flex flex-col items-center justify-center gap-2">
          <svg className="w-8 h-8 text-walnut" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-5.1-6-10a6 6 0 1112 0c0 4.9-6 10-6 10z" />
            <circle cx="12" cy="11" r="2.2" />
          </svg>
          <p className="text-sm text-walnut-dark font-medium">{s.address || t('about.mapPlaceholder')}</p>
          <p className="text-xs text-muted">{t('about.mapHint')}</p>
        </div>
      </div>
    </div>
  );
}
