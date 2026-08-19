/**
 * 404 页面（PRD §5.7 P1）
 */
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-24 text-center">
      <div className="font-serif text-6xl text-walnut">404</div>
      <h1 className="mt-4 font-serif text-2xl text-walnut-dark">{t('notFound.title')}</h1>
      <p className="mt-3 text-muted text-sm">{t('notFound.desc')}</p>
      <Link
        to="/"
        className="inline-flex items-center justify-center mt-8 min-h-[44px] px-8 rounded-md bg-walnut text-cream text-sm font-medium hover:bg-walnut-dark transition-colors"
      >
        {t('notFound.backHome')}
      </Link>
    </div>
  );
}
