const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const NUMBER_FORMATTER = new Intl.NumberFormat('en-US');

function toDate(value) {
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  if (typeof value === 'string' && value.trim()) return new Date(value);
  return null;
}

/** "December 26, 2026" — long editorial date. */
export function formatDate(value) {
  const date = toDate(value);
  if (!date || Number.isNaN(date.getTime())) return '';
  return DATE_FORMATTER.format(date);
}

/** "Dec 26, 2026" — compact date for cards and tables. */
export function formatShortDate(value) {
  const date = toDate(value);
  if (!date || Number.isNaN(date.getTime())) return '';
  return SHORT_DATE_FORMATTER.format(date);
}

/** "Just now", "12 min ago", "3 h ago", "2 days ago", then a full date. */
export function formatRelativeTime(value, now = Date.now()) {
  const date = toDate(value);
  if (!date || Number.isNaN(date.getTime())) return '';
  const diffMs = now - date.getTime();
  if (Number.isNaN(diffMs)) return formatDate(date);
  if (diffMs < 45 * 1000) return 'Just now';
  const minutes = Math.floor(diffMs / (60 * 1000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? '1 day ago' : `${days} days ago`;
  return formatDate(date);
}

/** Removes lightweight markdown syntax so plain-text previews read cleanly. */
export function stripMarkdown(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/\r\n/g, '\n')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}[-*+]\s+/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Truncates text at a word boundary and appends an ellipsis when shortened. */
export function excerpt(text, maxLength = 170) {
  const clean = stripMarkdown(text);
  if (clean.length <= maxLength) return clean;
  const slice = clean.slice(0, Math.max(0, maxLength - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[\s,.;:!?-]+$/, '')}…`;
}

export function getWordCount(text) {
  if (typeof text !== 'string') return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/** Average adult reading speed of ~200 words per minute, minimum one minute. */
export function getReadingTime(text) {
  return Math.max(1, Math.ceil(getWordCount(text) / 200));
}

export function getInitials(value) {
  if (typeof value !== 'string') return '?';
  const words = value
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function formatNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0';
  return NUMBER_FORMATTER.format(number);
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return Number(count) === 1 ? singular : plural;
}

/** Populated post.userId is an object; older records may only carry an id. */
export function getAuthor(post) {
  if (!post || !post.userId) return null;
  if (typeof post.userId === 'string') return { _id: post.userId, username: 'Unknown author', profilePicture: '' };
  return post.userId;
}

export function formatBytes(bytes) {
  const number = Number(bytes);
  if (!Number.isFinite(number) || number <= 0) return '0 KB';
  if (number < 1024 * 1024) return `${Math.max(1, Math.round(number / 1024))} KB`;
  return `${(number / (1024 * 1024)).toFixed(1)} MB`;
}
