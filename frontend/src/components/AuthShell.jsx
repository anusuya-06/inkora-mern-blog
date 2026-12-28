import { Link } from 'react-router-dom';
import { FiFeather } from 'react-icons/fi';

/** Centered card layout shared by the Login and Register pages. */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="container-site py-10 sm:py-16">
      <div className="mx-auto max-w-md rounded-lg border border-line bg-surface p-6 sm:p-8">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          aria-label="Inkora — home"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
            <FiFeather aria-hidden="true" className="h-4 w-4" />
          </span>
          <span className="font-display text-2xl font-bold leading-none tracking-[-0.02em] text-ink">
            Inkora<span className="text-accent">.</span>
          </span>
        </Link>

        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>}

        <div className="mt-6">{children}</div>

        {footer && <div className="mt-6 border-t border-line pt-5 text-sm text-muted">{footer}</div>}
      </div>
    </div>
  );
}
