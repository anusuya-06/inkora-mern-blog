export default function Loader({ label = 'Loading…', variant = 'page', className = '' }) {
  if (variant === 'inline') {
    return (
      <span
        role="status"
        aria-label={label}
        className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-line border-t-accent ${className}`}
      />
    );
  }
  return (
    <div
      role="status"
      className={`flex min-h-[45vh] w-full flex-col items-center justify-center gap-4 py-20 ${className}`}
    >
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-accent" aria-hidden="true" />
      <span className="text-sm font-medium text-muted">{label}</span>
    </div>
  );
}

function SkeletonBlock({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-line/70 ${className}`} />;
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <SkeletonBlock className="aspect-[16/9] rounded-none" />
      <div className="space-y-3 p-5">
        <SkeletonBlock className="h-3 w-24" />
        <SkeletonBlock className="h-5 w-full" />
        <SkeletonBlock className="h-5 w-3/4" />
        <SkeletonBlock className="h-3 w-full" />
        <SkeletonBlock className="h-3 w-5/6" />
        <div className="flex items-center gap-2 pt-3">
          <SkeletonBlock className="h-7 w-7 rounded-full" />
          <SkeletonBlock className="h-3 w-28" />
        </div>
      </div>
    </div>
  );
}

export function PostGridSkeleton({ count = 6, columns = 3 }) {
  const gridClass = columns === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3';
  return (
    <div role="status" aria-label="Loading stories" className={`grid gap-6 ${gridClass}`}>
      {Array.from({ length: count }, (_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}

export function FeaturedSkeleton() {
  return (
    <div role="status" aria-label="Loading featured story" className="grid overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-[1.15fr_0.85fr]">
      <SkeletonBlock className="min-h-[240px] rounded-none sm:min-h-[320px] lg:min-h-[420px]" />
      <div className="space-y-4 p-7 sm:p-10">
        <SkeletonBlock className="h-3 w-28" />
        <SkeletonBlock className="h-9 w-full" />
        <SkeletonBlock className="h-9 w-4/5" />
        <SkeletonBlock className="h-3 w-full" />
        <SkeletonBlock className="h-3 w-11/12" />
        <SkeletonBlock className="h-3 w-2/3" />
        <div className="flex items-center gap-3 pt-4">
          <SkeletonBlock className="h-9 w-9 rounded-full" />
          <SkeletonBlock className="h-3 w-32" />
        </div>
        <SkeletonBlock className="h-10 w-40" />
      </div>
    </div>
  );
}

export function PostDetailsSkeleton() {
  return (
    <div role="status" aria-label="Loading story" className="container-site py-10 sm:py-14">
      <div className="mx-auto max-w-reading space-y-4">
        <SkeletonBlock className="h-3 w-32" />
        <SkeletonBlock className="h-11 w-full" />
        <SkeletonBlock className="h-11 w-4/5" />
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-4 w-2/3" />
        <div className="flex items-center gap-3 pt-4">
          <SkeletonBlock className="h-10 w-10 rounded-full" />
          <SkeletonBlock className="h-3 w-40" />
        </div>
      </div>
      <SkeletonBlock className="mx-auto mt-10 aspect-[16/9] w-full max-w-5xl" />
      <div className="mx-auto mt-12 max-w-reading space-y-4">
        {Array.from({ length: 7 }, (_, index) => (
          <SkeletonBlock key={index} className={`h-4 ${index % 3 === 2 ? 'w-3/4' : 'w-full'}`} />
        ))}
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 4 }) {
  return (
    <div role="status" aria-label="Loading stories" className="space-y-4">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex gap-4 rounded-xl border border-line bg-surface p-4 sm:gap-6 sm:p-5">
          <SkeletonBlock className="h-24 w-32 shrink-0 sm:h-28 sm:w-44" />
          <div className="flex-1 space-y-3 py-1">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-5 w-3/4" />
            <SkeletonBlock className="h-3 w-40" />
          </div>
        </div>
      ))}
    </div>
  );
}
