/**
 * 首页（UIUX §4.2）：Hero 上下页轮播 + 品牌实力 + 四大优势 + 精选入口
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useHome } from '../api';
import type { HomeData } from '../api/types';
import { EmptyState } from '../components/UI';

// ---------- Hero 上下页轮播（UIUX §4.2.1） ----------
function HeroCarousel({ home }: { home: HomeData | null | undefined }) {
  const [index, setIndex] = useState(0);
  const timerRef = useRef<number | null>(null);
  // 健壮性守卫：home 可能为 null/undefined（API 失败时 useQuery 的 data 会短暂为 undefined），
  // 此处用可选链避免 'Cannot read properties of undefined (reading length)' 崩溃整个 React 树。
  const banners = home?.banners ?? [];
  const len = banners.length;

  // 自动轮播 5s，尊重 prefers-reduced-motion（L323-324）
  useEffect(() => {
    if (len <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timerRef.current = window.setInterval(() => {
      setIndex((i) => (i + 1) % len);
    }, 5000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [len]);

  if (len === 0) {
    return <div className="rounded-3xl min-h-[420px] md:min-h-[520px] flex items-center justify-center bg-walnut-dark text-cream/80">—</div>;
  }

  const current = banners[index % len];
  // 背景色始终应用：有图时仍是左半深色块+右半图片混排，无图时全幅渐变兜底
  // 这样插入图片不会"覆盖"掉背景色调，文案反白文字始终在深色底上清晰可读
  const bgStyle = { background: current.tone || 'linear-gradient(135deg,#4A3225,#6B4A35)' };
  const prev = () => setIndex((i) => (i - 1 + len) % len);
  const next = () => setIndex((i) => (i + 1) % len);

  return (
    <div
      className="rounded-3xl overflow-hidden min-h-[420px] md:min-h-[520px] flex items-stretch relative"
      style={bgStyle}
    >
      {/* 左文案 */}
      <div className="flex-1 flex flex-col justify-center px-8 md:px-14 py-10 text-cream relative z-10">
        <p className="text-xs md:text-sm tracking-widest uppercase text-cream/70 mb-4">
          {home?.settings?.hero_eyebrow || '栖木家居 · 原木生活美学'}
        </p>
        <h1 className="font-serif text-3xl md:text-5xl font-semibold leading-tight">
          {current.title}
        </h1>
        <p className="mt-4 text-sm md:text-base text-cream/80 max-w-md leading-relaxed">{current.sub}</p>
        {current.link && (
          <Link
            to={current.link}
            className="inline-flex items-center justify-center mt-7 w-fit min-h-[44px] px-6 rounded-md bg-cream text-walnut-dark font-medium text-sm hover:bg-white transition-colors"
          >
            查看详情 →
          </Link>
        )}
      </div>

      {/* 右主视觉（可点击） */}
      {current.image ? (
        <Link
          to={current.link || '/'}
          className="hidden md:block w-[46%] relative overflow-hidden"
          aria-label={current.title || 'Banner'}
        >
          <img src={current.image} alt={current.title || ''} className="absolute inset-0 w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
        </Link>
      ) : (
        <div className="hidden md:block w-[46%] relative" />
      )}

      {/* 箭头 */}
      <button
        onClick={prev}
        aria-label="上一张"
        className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-cream/20 text-cream flex items-center justify-center hover:bg-cream/30 focus-ring"
      >
        ‹
      </button>
      <button
        onClick={next}
        aria-label="下一张"
        className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-cream/20 text-cream flex items-center justify-center hover:bg-cream/30 focus-ring"
      >
        ›
      </button>

      {/* dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {banners.map((b, i) => (
          <button
            key={b.id}
            onClick={() => setIndex(i)}
            aria-label={`第 ${i + 1} 张`}
            className={`w-2.5 h-2.5 rounded-full transition-colors ${i === index ? 'bg-cream' : 'bg-cream/40 hover:bg-cream/70'}`}
          />
        ))}
      </div>
    </div>
  );
}

// ---------- 首页 ----------
export default function Home() {
  const { t } = useTranslation();
  const { data: home, isLoading } = useHome();

  if (isLoading || !home) {
    return <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center text-muted">{t('common.loading')}</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6">
      {/* Hero */}
      <section className="mt-6">
        <HeroCarousel home={home} />
      </section>

      {/* 品牌实力数据（UIUX §4.2.2） */}
      {home.stats.length > 0 && (
        <section className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4">
          {home.stats.map((s, i) => (
            <div key={i} className="bg-white rounded-xl border border-line p-6 text-center card-hover">
              <div className="font-serif text-3xl md:text-4xl text-walnut">{s.value}</div>
              <div className="mt-2 text-sm text-muted">{s.label}</div>
            </div>
          ))}
        </section>
      )}

      {/* 四大优势（UIUX §4.2.3） */}
      {home.advantages.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl md:text-3xl text-center text-walnut-dark">
            {home.settings.adv_title || t('home.advantagesTitle')}
          </h2>
          <p className="mt-2 text-center text-sm text-muted">
            {home.settings.adv_sub || t('home.advantagesSub')}
          </p>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {home.advantages.map((a, i) => (
              <div key={i} className="bg-white rounded-xl border border-line p-6 card-hover">
                <div className="w-12 h-12 rounded-lg bg-walnut/10 flex items-center justify-center">
                  <svg className="w-6 h-6 text-walnut" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l8 4v5c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V7l8-4z" />
                  </svg>
                </div>
                <h3 className="mt-4 font-serif text-lg text-walnut-dark">{a.title}</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">{a.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 产品系列入口（UIUX §4.2.4） */}
      {home.categories.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl md:text-3xl text-center text-walnut-dark">
            {home.settings.series_title || t('home.seriesTitle')}
          </h2>
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {home.categories.map((c) => (
              <Link
                key={c.id}
                to={`/products/center?category=${c.id}`}
                className="rounded-xl overflow-hidden border border-line card-hover bg-white"
              >
                <div className="h-32 relative">
                  {c.img ? (
                    /* 首屏主图：紧贴 hero 下方，5 列分类卡可能部分在视口边缘，
                       改 eager + fetchpriority=high，避免 Chrome「Intervention: lazy 占位」警告
                       注：DOM 属性是小写 fetchpriority（React camelCase 写法会触发
                       "React does not recognize the prop" 警告） */
                    <img
                      src={c.img}
                      alt={c.name}
                      loading="eager"
                      // @ts-expect-error fetchpriority 是 HTML 原生属性（小写），React 类型未声明
                      fetchpriority="high"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full" style={{ background: c.cover || '#A9744F' }} role="img" aria-label={c.name} />
                  )}
                </div>
                <div className="p-4 text-center font-serif text-walnut-dark">{c.name}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 新案例精选（前 3） */}
      {home.cases.length > 0 && (
        <section className="mt-16">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl md:text-3xl text-walnut-dark">
              {home.settings.case_title || t('home.casesTitle')}
            </h2>
            <Link to="/products/cases" className="text-sm text-walnut hover:underline">{t('home.viewAll')}</Link>
          </div>
          <div className="mt-6 grid md:grid-cols-3 gap-5">
            {home.cases.map((c) => (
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
                  <h3 className="mt-1 font-serif text-lg text-walnut-dark">{c.title}</h3>
                  {c.summary && <p className="mt-2 text-sm text-muted line-clamp-2">{c.summary}</p>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 新闻精选（前 3） */}
      {home.news.length > 0 && (
        <section className="mt-16">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl md:text-3xl text-walnut-dark">
              {home.settings.news_title || t('home.newsTitle')}
            </h2>
            <Link to="/news" className="text-sm text-walnut hover:underline">{t('home.moreNews')}</Link>
          </div>
          <div className="mt-6 grid md:grid-cols-3 gap-5">
            {home.news.map((n) => (
              <Link key={n.id} to={`/news/${n.id}`} className="bg-white rounded-xl border border-line p-5 card-hover">
                <div className="text-xs text-muted">
                  {n.publish_time ? n.publish_time.slice(0, 10) : ''} · {n.category === 'company' ? t('news.company') : t('news.industry')}
                </div>
                <h3 className="mt-2 font-serif text-lg text-walnut-dark line-clamp-1">{n.title}</h3>
                {n.summary && <p className="mt-2 text-sm text-muted line-clamp-2">{n.summary}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {home.news.length === 0 && home.cases.length === 0 && home.categories.length === 0 && (
        <EmptyState className="py-24" />
      )}
    </div>
  );
}
