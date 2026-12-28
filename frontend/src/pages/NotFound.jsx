import { Link } from 'react-router-dom';
import { FiArrowLeft, FiEdit3, FiSearch } from 'react-icons/fi';

export default function NotFound() {
  return (
    <div className="container-site py-16 sm:py-24">
      <div className="mx-auto max-w-lg text-center">
        <p className="text-6xl font-bold text-ink">404</p>
        <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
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
  );
}
