import { Link } from 'react-router-dom';
import { FiArrowLeft, FiEdit3, FiSearch } from 'react-icons/fi';

export default function NotFound() {
  return (
    <div className="container-site py-16 sm:py-24">
      <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="relative overflow-hidden bg-sand px-6 py-12 text-center sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-12 -top-16 h-48 w-48 rounded-full border border-accent/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-accent-soft/80"
          />
          <p className="eyebrow relative">Error 404</p>
          <p className="relative mt-3 font-display text-[5.5rem] font-bold leading-none tracking-[-0.04em] text-ink sm:text-[7rem]">
            4<span className="italic text-accent">0</span>4
          </p>
          <p className="relative mt-3 font-serif text-[1.05rem] italic text-ink/70">
            A blank page where a story should be.
          </p>
        </div>

        <div className="px-6 py-9 text-center sm:px-12 sm:py-11">
          <h1 className="font-display text-[1.9rem] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[2.3rem]">
            We couldn&apos;t find that page
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-muted">
            The link may be broken, or the page may have been moved or removed. Let&apos;s get you
            back to something worth reading.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Link to="/" className="btn btn-primary">
              <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
              Back to home
            </Link>
            <Link to="/?search=design" className="btn btn-secondary">
              <FiSearch aria-hidden="true" className="h-4 w-4" />
              Browse stories
            </Link>
            <Link to="/create-post" className="btn btn-ghost">
              <FiEdit3 aria-hidden="true" className="h-4 w-4" />
              Write a story
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
