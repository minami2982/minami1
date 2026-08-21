/**
 * 通用小组件：EmptyState / Pagination / PageHeader（UIUX §4.8）
 *
 * Pagination 设计（2026-08-21 升级）：
 *   - 新增「首页 / 上一页 / 页码按钮组（含 … 折叠）/ 下一页 / 末页」
 *   - 新增「跳转到 N 页」输入框 + 提交按钮（受控、纯数字、最大长度自适应总页数）
 *   - 总页数 ≤ 1 也展示控件结构（让用户感知分页能力存在）
 *   - 受 i18n 文案控制：first/last/prev/next/goto/page/total/items
 */
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

// ---------- EmptyState ----------
export function EmptyState({ text, className = '' }: { text?: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={`text-center text-muted py-12 ${className}`}>{text || t('common.empty')}</div>
  );
}

// ---------- PageHeader ----------
export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="text-center py-12">
      <h1 className="font-serif text-3xl md:text-4xl text-walnut-dark">{title}</h1>
      {subtitle && <p className="mt-3 text-muted text-sm md:text-base">{subtitle}</p>}
    </div>
  );
}

// ---------- Pagination ----------
interface PaginationProps {
  page: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
  /** 折叠窗口大小（含首末页），默认 7。建议 ≥5，奇数利于居中显示当前页 */
  maxButtons?: number;
}

/**
 * 生成页码数组：在 maxButtons 窗口内保留首末各一 + 当前页居中 + 折叠 … 。
 * 输入/输出：
 *   - curr: 当前页（>= 1）
 *   - total: 总页数（>= 1）
 *   - max: 期望最多展示的页码按钮数
 * 例：max=7, curr=5, total=20 → [1, '…', 4, 5, 6, '…', 20]
 */
function buildPageList(curr: number, total: number, max: number): (number | '…')[] {
  if (total <= max) return Array.from({ length: total }, (_, i) => i + 1);
  // 两侧滑窗半径：去掉首末与当前位置后均分给左右
  const half = Math.max(1, Math.floor((max - 3) / 2));
  const left = Math.max(2, curr - half);
  const right = Math.min(total - 1, curr + half);
  const out: (number | '…')[] = [1];
  if (left > 2) out.push('…');
  for (let i = left; i <= right; i++) out.push(i);
  if (right < total - 1) out.push('…');
  out.push(total);
  return out;
}

export function Pagination({ page, total, pageSize, onChange, maxButtons = 7 }: PaginationProps) {
  const { t } = useTranslation();
  const pages = Math.max(Math.ceil(total / pageSize), 1);

  // 跳页输入受控：纯数字字符串，长度自适应总页数
  const [goto, setGoto] = useState('');
  const gotoRef = useRef<HTMLInputElement>(null);
  const maxLen = String(pages).length;

  const items = useMemo(
    () => buildPageList(Math.min(Math.max(page, 1), pages), pages, maxButtons),
    [page, pages, maxButtons],
  );

  /**
   * 提交跳页：纯校验 → 计算合法目标 → 触发 onChange。
   * 失败（非数字 / 越界）静默忽略，避免弹窗打断操作流。
   * 成功跳转后清空输入框，让用户感知动作已完成。
   */
  const submitJump = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseInt(goto, 10);
    if (!Number.isFinite(n)) return;
    const target = Math.min(Math.max(n, 1), pages);
    if (target !== page) onChange(target);
    setGoto('');
    gotoRef.current?.blur();
  };

  // 单页时也展示控件（按钮全部禁用 → 让用户感知"分页在那里"）
  const classBase =
    'min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center rounded-md border text-sm font-medium transition-colors focus-ring';
  const classNormal = `${classBase} border-line text-ink bg-white hover:bg-cream disabled:opacity-40 disabled:cursor-not-allowed`;
  const classActive = `${classBase} border-walnut bg-walnut text-cream hover:bg-walnut`;

  return (
    <nav aria-label="pagination" className="flex flex-wrap items-center justify-center gap-2 py-10">
      {/* 首页 */}
      <button
        type="button"
        className={classNormal}
        disabled={page <= 1}
        onClick={() => onChange(1)}
        aria-label={t('common.first')}
        title={t('common.first')}
      >
        «
      </button>
      {/* 上一页 */}
      <button
        type="button"
        className={classNormal}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label={t('common.prev')}
        title={t('common.prev')}
      >
        ‹
      </button>
      {/* 页码按钮组（含 … 折叠） */}
      {items.map((it, i) =>
        it === '…' ? (
          <span
            key={`ellipsis-${i}`}
            className="px-1 text-muted select-none"
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <button
            key={it}
            type="button"
            className={it === page ? classActive : classNormal}
            onClick={() => onChange(it)}
            aria-current={it === page ? 'page' : undefined}
            aria-label={`${t('common.goto')} ${it} ${t('common.page')}`}
          >
            {it}
          </button>
        ),
      )}
      {/* 下一页 */}
      <button
        type="button"
        className={classNormal}
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
        aria-label={t('common.next')}
        title={t('common.next')}
      >
        ›
      </button>
      {/* 末页 */}
      <button
        type="button"
        className={classNormal}
        disabled={page >= pages}
        onClick={() => onChange(pages)}
        aria-label={t('common.last')}
        title={t('common.last')}
      >
        »
      </button>
      {/* 总数 */}
      <span className="ml-1 text-sm text-muted">
        {t('common.total')} {total} {t('common.items')}
      </span>
      {/* 跳页输入 */}
      <form
        onSubmit={submitJump}
        className="ml-1 flex items-center gap-1"
        role="search"
        aria-label="pagination-jump"
      >
        <span className="text-sm text-muted">{t('common.goto')}</span>
        <input
          ref={gotoRef}
          inputMode="numeric"
          pattern="[0-9]*"
          value={goto}
          maxLength={maxLen}
          onChange={(e) => setGoto(e.target.value.replace(/[^0-9]/g, '').slice(0, maxLen))}
          onFocus={() => gotoRef.current?.select()}
          aria-label={t('common.goto')}
          className="h-[44px] w-14 text-center border border-line rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-walnut/40"
          placeholder="-"
        />
        <span className="text-sm text-muted">{t('common.page')}</span>
        <button
          type="submit"
          className="h-[44px] px-4 rounded-md border border-walnut bg-walnut text-cream text-sm font-medium hover:bg-walnut-dark transition-colors focus-ring"
          aria-label={t('common.go')}
        >
          {t('common.go')}
        </button>
      </form>
    </nav>
  );
}
