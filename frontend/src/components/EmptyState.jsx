import { FiBookOpen } from 'react-icons/fi';

export default function EmptyState({ icon: Icon = FiBookOpen, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 py-14 text-center sm:py-16 ${className}`}>
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Icon aria-hidden="true" className="h-6 w-6" />
      </span>
      <h2 className="mt-5 font-display text-2xl font-bold tracking-[-0.01em] text-ink">{title}</h2>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
