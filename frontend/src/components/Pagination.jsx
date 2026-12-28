import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { buildPageList } from '../utils/pagination';

export default function Pagination({ page, pages, onChange, className = '' }) {
  if (!pages || pages <= 1) return null;
  const items = buildPageList(page, pages);

  return (
    <nav aria-label="Pagination" className={`flex items-center justify-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm font-medium text-ink transition hover:border-ink/25 hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Previous page"
      >
        <FiChevronLeft aria-hidden="true" className="h-4 w-4" />
        <span className="hidden sm:inline">Previous</span>
      </button>

      <ul className="hidden items-center gap-1.5 sm:flex">
        {items.map((item) =>
          typeof item === 'number' ? (
            <li key={item}>
              <button
                type="button"
                onClick={() => onChange(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? 'page' : undefined}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-md border text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper ${
                  item === page
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-surface text-ink hover:border-ink/25 hover:bg-paper'
                }`}
              >
                {item}
              </button>
            </li>
          ) : (
            <li key={item} aria-hidden="true" className="px-1 text-sm text-muted">
              …
            </li>
          ),
        )}
      </ul>

      <span className="px-2 text-sm font-medium text-muted sm:hidden" aria-current="page">
        Page {page} of {pages}
      </span>

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm font-medium text-ink transition hover:border-ink/25 hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <FiChevronRight aria-hidden="true" className="h-4 w-4" />
      </button>
    </nav>
  );
}
