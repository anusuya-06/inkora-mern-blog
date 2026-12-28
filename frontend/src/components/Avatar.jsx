import { useState } from 'react';
import { resolveImageUrl } from '../services/api';
import { getInitials } from '../utils/format';

const SIZE_CLASSES = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-24 w-24 text-2xl sm:h-28 sm:w-28',
};

/**
 * Circular avatar that always renders something sensible: the image when it
 * loads, and the person's initials if it is missing or fails to load.
 */
export default function Avatar({ src, name = '', size = 'md', className = '', alt }) {
  const resolved = resolveImageUrl(src, '/images/avatars/default.svg');
  const [failedSrc, setFailedSrc] = useState(null);
  const showFallback = !src || failedSrc === resolved;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <span
      className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full border border-line bg-accent-soft font-semibold uppercase tracking-wide text-accent-hover ${sizeClass} ${className}`}
    >
      {showFallback ? (
        <span aria-hidden={alt ? undefined : 'true'} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
          {getInitials(name)}
        </span>
      ) : (
        <img
          src={resolved}
          alt={alt || ''}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(resolved)}
        />
      )}
    </span>
  );
}
