/**
 * 页脚（UIUX §4.1.3）：品牌简介 / 快速导航 / 联系方式 + 版权备案
 */
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../api';

export default function Footer() {
  const { t } = useTranslation();
  const { data: settings } = useSettings();

  const phone = settings?.phone || '400-000-0000';
  const email = settings?.email || 'hello@qimuhome.com';
  const address = settings?.address || '';
  const copyright = settings?.copyright || '';
  const icp = settings?.icp || '';

  return (
    <footer className="bg-walnut-dark text-cream/80 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid md:grid-cols-3 gap-10">
        {/* 品牌简介 */}
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-9 h-9 rounded-lg bg-cream text-walnut-dark flex items-center justify-center font-serif text-xl">
              栖
            </span>
            <span className="font-serif text-lg text-cream">栖木家居</span>
          </div>
          <p className="text-sm leading-relaxed text-cream/70">
            {t('home.heroEyebrow')} — {address}
          </p>
        </div>

        {/* 快速导航 */}
        <div>
          <h3 className="text-sm font-medium text-cream mb-3">{t('footer.quickNav')}</h3>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-cream" to="/products/center">{t('nav.productsCenter')}</Link></li>
            <li><Link className="hover:text-cream" to="/products/cases">{t('nav.cases')}</Link></li>
            <li><Link className="hover:text-cream" to="/news">{t('nav.news')}</Link></li>
            <li><Link className="hover:text-cream" to="/recruit">{t('nav.recruit')}</Link></li>
            <li><Link className="hover:text-cream" to="/about/contact">{t('nav.contact')}</Link></li>
          </ul>
        </div>

        {/* 联系方式 */}
        <div>
          <h3 className="text-sm font-medium text-cream mb-3">{t('footer.contact')}</h3>
          <ul className="space-y-2 text-sm text-cream/70">
            <li>{t('about.address')}：{address}</li>
            <li>{t('about.phoneLabel')}：{phone}</li>
            <li>{t('about.emailLabel')}：{email}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cream/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-cream/60">
          <span>{copyright || `© 2026 栖木家居 ${t('footer.copyright')}`}</span>
          <span>{t('footer.icp')}：{icp || '—'}</span>
        </div>
      </div>
    </footer>
  );
}
