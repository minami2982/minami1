/**
 * 顶部导航（UIUX §4.1.1-4.1.2）：Logo + 5 个一级菜单下拉 + 语言切换 + 移动端汉堡
 */
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { setLang } from '../api/client';
import i18n from '../i18n';

interface MenuChild {
  label: string;
  to: string;
}

const MENUS: { key: string; to?: string; children?: MenuChild[] }[] = [
  { key: 'nav.home', to: '/' },
  {
    key: 'nav.products',
    children: [
      { label: 'nav.productsCenter', to: '/products/center' },
      { label: 'nav.cases', to: '/products/cases' },
    ],
  },
  {
    key: 'nav.news',
    children: [
      { label: 'nav.companyNews', to: '/news?cat=company' },
      { label: 'nav.industryNews', to: '/news?cat=industry' },
    ],
  },
  {
    key: 'nav.recruit',
    children: [
      { label: 'nav.socialRecruit', to: '/recruit?type=social' },
      { label: 'nav.campusRecruit', to: '/recruit?type=campus' },
    ],
  },
  {
    key: 'nav.about',
    children: [
      { label: 'nav.aboutQimu', to: '/about/qimu' },
      { label: 'nav.history', to: '/about/history' },
      { label: 'nav.brand', to: '/about/brand' },
      { label: 'nav.booking', to: '/about/booking' },
      { label: 'nav.contact', to: '/about/contact' },
    ],
  },
];

function HamburgerIcon() {
  return (
    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg className="w-3.5 h-3.5 ml-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

export default function Navbar() {
  const { t, i18n: i18nInstance } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleLang = () => {
    const next: 'zh' | 'en' = i18nInstance.language === 'en' ? 'zh' : 'en';
    setLang(next);
    i18n.changeLanguage(next);
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-50 bg-cream/90 backdrop-blur border-b border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-6">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0" onClick={closeMobile}>
          <span className="w-9 h-9 rounded-lg bg-walnut text-cream flex items-center justify-center font-serif text-xl">
            栖
          </span>
          <span className="font-serif text-xl text-walnut-dark tracking-wide hidden sm:block">栖木家居</span>
        </Link>

        {/* 桌面导航 */}
        <nav className="hidden lg:flex items-center gap-1 flex-1 justify-center" aria-label="主导航">
          {MENUS.map((menu) =>
            menu.to ? (
              <NavLink
                key={menu.key}
                to={menu.to}
                className={({ isActive }) =>
                  `nav-link px-3 py-2 text-sm font-medium min-h-[44px] flex items-center text-ink hover:text-walnut ${
                    isActive ? 'active text-walnut' : ''
                  }`
                }
              >
                {t(menu.key)}
              </NavLink>
            ) : (
              <div key={menu.key} className="relative group">
                <button
                  className="nav-link px-3 py-2 text-sm font-medium min-h-[44px] flex items-center text-ink hover:text-walnut"
                  aria-haspopup="true"
                >
                  {t(menu.key)}
                  <ChevronIcon />
                </button>
                <div className="absolute left-0 mt-2 w-44 bg-white rounded-xl shadow-lg border border-line py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible dropdown-panel z-10">
                  {menu.children!.map((child) => (
                    <Link
                      key={child.to}
                      to={child.to}
                      className="block px-4 py-2.5 text-sm text-ink hover:bg-cream hover:text-walnut"
                    >
                      {t(child.label)}
                    </Link>
                  ))}
                </div>
              </div>
            ),
          )}
        </nav>

        {/* 右侧：语言切换 + 汉堡 */}
        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={toggleLang}
            className="min-h-[44px] px-3 rounded-md text-sm font-medium text-walnut border border-walnut/30 hover:bg-walnut/10 focus-ring"
            aria-label="切换语言"
          >
            {t('nav.switchLang')}
          </button>
          <button
            className="lg:hidden min-h-[44px] w-11 flex items-center justify-center text-ink hover:text-walnut focus-ring"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="打开菜单"
            aria-expanded={mobileOpen}
          >
            <HamburgerIcon />
          </button>
        </div>
      </div>

      {/* 移动端菜单 */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-line bg-cream px-4 py-3 space-y-1">
          {MENUS.map((menu) => (
            <div key={menu.key}>
              {menu.to ? (
                <Link
                  to={menu.to}
                  onClick={closeMobile}
                  className="block py-2.5 text-sm font-medium text-ink hover:text-walnut"
                >
                  {t(menu.key)}
                </Link>
              ) : (
                <>
                  <div className="pt-2 pb-1 text-xs text-muted uppercase tracking-wide">{t(menu.key)}</div>
                  {menu.children!.map((child) => (
                    <Link
                      key={child.to}
                      to={child.to}
                      onClick={closeMobile}
                      className="block py-2 pl-3 text-sm text-ink hover:text-walnut"
                    >
                      {t(child.label)}
                    </Link>
                  ))}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
