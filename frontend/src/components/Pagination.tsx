import { Link } from 'react-router-dom';

interface PaginationProps {
  currentPage: number;
  lastPage: number;
  total: number;
  perPage: number;
  onPageChange?: (page: number) => void;
  loading?: boolean;
  /** Address of a page. With it the numbers are real links, which search engines can follow. */
  hrefFor?: (page: number) => string;
}

export default function Pagination({
  currentPage,
  lastPage,
  total,
  perPage,
  onPageChange,
  loading = false,
  hrefFor,
}: PaginationProps) {
  const startItem = (currentPage - 1) * perPage + 1;
  const endItem = Math.min(currentPage * perPage, total);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;
    
    if (lastPage <= maxVisiblePages) {
      for (let i = 1; i <= lastPage; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= Math.min(5, lastPage); i++) {
          pages.push(i);
        }
        if (lastPage > 5) {
          pages.push('...');
          pages.push(lastPage);
        }
      } else if (currentPage >= lastPage - 2) {
        pages.push(1);
        if (lastPage > 5) {
          pages.push('...');
        }
        for (let i = Math.max(lastPage - 4, 1); i <= lastPage; i++) {
          if (i > 1) pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(lastPage);
      }
    }
    
    return pages;
  };

  if (lastPage <= 1) return null;

  const numberStyle = (active: boolean) =>
    `px-3 py-2 text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${active ? 'bg-blue-700 text-white' : 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50'}`;
  const stepStyle = 'px-3 py-2 text-sm font-medium text-slate-500 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
  const step = (page: number, end: boolean, label: string, path: string) => {
    const arrow = (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={path} />
      </svg>
    );
    return hrefFor && !end ? (
      <Link to={hrefFor(page)} aria-label={label} className={stepStyle}>
        {arrow}
      </Link>
    ) : (
      <button type="button" onClick={() => onPageChange?.(page)} disabled={end || loading} aria-label={label} className={stepStyle}>
        {arrow}
      </button>
    );
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
      {/* Results info */}
      <div className="text-sm text-gray-700">
        Showing {startItem} to {endItem} of {total} results
      </div>

      {/* Pagination controls */}
      <div className="flex items-center gap-2">
        {step(currentPage - 1, currentPage === 1, 'Previous page', 'M15 19l-7-7 7-7')}
        <div className="flex items-center gap-1">
          {getPageNumbers().map((page, index) =>
            typeof page === 'string' ? (
              <span key={index} className="px-2 py-2 text-sm text-slate-500">
                …
              </span>
            ) : hrefFor ? (
              <Link key={index} to={hrefFor(page)} aria-label={`Page ${page}`} aria-current={currentPage === page ? 'page' : undefined} className={numberStyle(currentPage === page)}>
                {page}
              </Link>
            ) : (
              <button key={index} type="button" onClick={() => onPageChange?.(page)} disabled={loading} aria-current={currentPage === page ? 'page' : undefined} className={numberStyle(currentPage === page)}>
                {page}
              </button>
            ),
          )}
        </div>
        {step(currentPage + 1, currentPage === lastPage, 'Next page', 'M9 5l7 7-7 7')}
      </div>
    </div>
  );
}