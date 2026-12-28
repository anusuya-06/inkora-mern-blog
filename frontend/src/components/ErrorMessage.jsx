import { FiAlertCircle, FiRefreshCw } from 'react-icons/fi';

export default function ErrorMessage({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
  retryLabel = 'Try again',
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-start gap-4 rounded-lg border border-danger/20 bg-danger-soft p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${className}`}
    >
      <div className="flex items-start gap-3">
        <FiAlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
        <div>
          <p className="text-sm font-semibold leading-snug text-ink">{title}</p>
          {message && <p className="mt-1 text-sm leading-relaxed text-ink/70">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-secondary btn-sm shrink-0">
          <FiRefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
          {retryLabel}
        </button>
      )}
    </div>
  );
}
