/**
 * 通用小组件：EmptyState / Pagination / PageHeader（UIUX §4.8）
 */
import { useTranslation } from 'react-i18next';

export function EmptyState({ text, className = '' }: { text?: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={`text-center text-muted py-12 ${className}`}>{text || t('common.empty')}</div>
  );
}

interface PaginationProps {
  page: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, total, pageSize, onChange }: PaginationProps) {
  const { t } = useTranslation();
  const pages = Math.max(Math.ceil(total / pageSize), 1);
  if (pages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 py-8">
      <button
        className="min-h-[44px] px-4 rounded-md border border-line text-sm text-ink hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed focus-ring"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ‹
      </button>
      <span className="px-3 text-sm text-muted">
        {t('common.page')} {page} / {pages}（{t('common.total')} {total} {t('common.items')}）
      </span>
      <button
        className="min-h-[44px] px-4 rounded-md border border-line text-sm text-ink hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed focus-ring"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        ›
      </button>
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="text-center py-12">
      <h1 className="font-serif text-3xl md:text-4xl text-walnut-dark">{title}</h1>
      {subtitle && <p className="mt-3 text-muted text-sm md:text-base">{subtitle}</p>}
    </div>
  );
}
