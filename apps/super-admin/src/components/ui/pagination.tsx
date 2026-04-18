'use client';

import Link from 'next/link';

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export interface PaginationProps {
  page: number;
  totalPages: number;
  hrefBuilder?: (page: number) => string;
  onPageChange?: (page: number) => void;
  className?: string;
  summaryLabel?: string;
}

function pageWindow(page: number, totalPages: number) {
  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  return Array.from(pages)
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);
}

export function Pagination({
  page,
  totalPages,
  hrefBuilder,
  onPageChange,
  className,
  summaryLabel,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = pageWindow(page, totalPages);

  function renderTrigger(targetPage: number, label: React.ReactNode, active = false) {
    const commonClassName = cx('ui-pagination-link', active && 'is-active');
    if (hrefBuilder) {
      return (
        <Link
          href={hrefBuilder(targetPage)}
          className={commonClassName}
          aria-current={active ? 'page' : undefined}
        >
          {label}
        </Link>
      );
    }

    return (
      <button
        type="button"
        className={commonClassName}
        aria-current={active ? 'page' : undefined}
        onClick={() => onPageChange?.(targetPage)}
      >
        {label}
      </button>
    );
  }

  return (
    <nav className={cx('ui-pagination', className)} aria-label="Pagination">
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {summaryLabel ?? `Page ${page} of ${totalPages}`}
      </span>
      <div className="ui-pagination-group">
        {page > 1 ? (
          renderTrigger(page - 1, 'Previous')
        ) : (
          <span className="ui-pagination-link is-disabled">Previous</span>
        )}
      </div>
      <div className="ui-pagination-group">
        {pages.map((item) => renderTrigger(item, item, item === page))}
      </div>
      <div className="ui-pagination-group">
        {page < totalPages ? (
          renderTrigger(page + 1, 'Next')
        ) : (
          <span className="ui-pagination-link is-disabled">Next</span>
        )}
      </div>
    </nav>
  );
}
