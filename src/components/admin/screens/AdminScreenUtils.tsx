'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function PaginationBar({ page, total, perPage, onPageChange }: {
  page: number; total: number; perPage: number; onPageChange: (p: number) => void;
}) {
  const totalPages = Math.ceil(total / perPage);
  if (totalPages <= 1) return null;
  return (
    <div className="pagination-bar">
      <span className="pagination-info">
        {Math.min((page - 1) * perPage + 1, total)}–{Math.min(page * perPage, total)} of {total}
      </span>
      <div className="pagination-controls">
        <button className="btn-icon" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft size={16} />
        </button>
        <span className="pagination-current">{page} / {totalPages}</span>
        <button className="btn-icon" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export function exportCSV(filename: string, headers: string[], rows: string[][]) {
  const csv = [headers, ...rows].map(r =>
    r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')
  ).join('\n');
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })),
    download: filename,
  });
  a.click();
}

export function askConfirm(
  setModal: (m: { open: boolean; title: string; message: string; onConfirm: () => void }) => void,
  title: string, message: string, onConfirm: () => void
) {
  setModal({ open: true, title, message, onConfirm });
}

export function matchesSearch(text: string, query: string) {
  return !query || text.toLowerCase().includes(query.toLowerCase());
}
