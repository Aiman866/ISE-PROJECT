import { useEffect, useState } from 'react';

import Icon from './Icon.jsx';

// Page numbers to show: always first and last, the current page and its neighbours, "…" gaps.
function pageList(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}

// Shared page control (S21). Renders nothing when everything fits on one page.
export default function Pagination({ page, totalPages, total, onChange, label = 'results', size = CLIENT_PAGE_SIZE }) {
  if (!totalPages || totalPages <= 1) return null;
  const go = (p) => {
    onChange(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total ?? page * size);
  return (
    <nav className="pagination" aria-label={`Pages of ${label}`}>
      {total != null && (
        <p className="pagination-summary">
          Showing{' '}
          <strong>
            {from}–{to}
          </strong>{' '}
          of <strong>{total}</strong> {label}
        </p>
      )}
      <button type="button" className="page-arrow" disabled={page <= 1} onClick={() => go(page - 1)} aria-label="Previous page">
        <Icon name="chevronLeft" size={20} />
        <span>Prev</span>
      </button>
      {pageList(page, totalPages).map((p) =>
        typeof p === 'string' ? (
          <span key={p} className="pagination-gap">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            className={p === page ? 'page-number current' : 'page-number'}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => go(p)}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" className="page-arrow" disabled={page >= totalPages} onClick={() => go(page + 1)} aria-label="Next page">
        <span>Next</span>
        <Icon name="chevronRight" size={20} />
      </button>
    </nav>
  );
}

// For lists already loaded in full (my connections, bills, notifications, reports): show one
// page at a time. Jumps back to a valid page when the list shrinks (e.g. after removing an item).
export const CLIENT_PAGE_SIZE = 10;

export function usePaged(items, pageSize = CLIENT_PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const list = items ?? [];
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const current = Math.min(page, totalPages);
  return {
    pageItems: list.slice((current - 1) * pageSize, current * pageSize),
    pager: { page: current, totalPages, total: list.length, onChange: setPage },
    reset: () => setPage(1),
  };
}

// Wraps an already-loaded list: renders one page of `items` with `children(item, serial)` and the
// pager; `serial` is the item's 1-based number in the whole list.
export function PagedList({ items, label, children, pageSize = CLIENT_PAGE_SIZE }) {
  const { pageItems, pager } = usePaged(items, pageSize);
  const first = (pager.page - 1) * pageSize + 1;
  return (
    <>
      {pageItems.map((item, i) => children(item, first + i))}
      <Pagination {...pager} label={label} size={pageSize} />
    </>
  );
}
