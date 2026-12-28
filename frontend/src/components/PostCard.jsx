import { Link } from 'react-router-dom';
import { FiMessageCircle } from 'react-icons/fi';
import { fallbackToDefaultCover, resolveImageUrl } from '../services/api';
import { excerpt, formatDate, getAuthor, getReadingTime } from '../utils/format';
import Avatar from './Avatar';

/** Editorial story card used in the home grid, profiles and related lists. */
export default function PostCard({ post }) {
  const author = getAuthor(post);
  const authorId = author?._id;
  const authorName = author?.username || 'Unknown author';
  const to = `/posts/${post._id}`;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition duration-200 hover:-translate-y-0.5 hover:border-ink/15 hover:shadow-card">
      <Link to={to} tabIndex={-1} aria-hidden="true" className="relative block aspect-[16/9] overflow-hidden bg-sand">
        <img
          src={resolveImageUrl(post.photo)}
          alt=""
          loading="lazy"
          decoding="async"
          onError={fallbackToDefaultCover}
          className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {(post.categories || []).slice(0, 2).map((category) => (
            <Link
              key={category}
              to={`/?category=${encodeURIComponent(category)}`}
              className="eyebrow transition hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {category}
            </Link>
          ))}
        </div>

        <h3 className="mt-2.5 font-display text-[1.35rem] font-bold leading-[1.22] tracking-[-0.01em] text-ink">
          <Link
            to={to}
            className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            {post.title}
          </Link>
        </h3>

        <p className="mt-2.5 line-clamp-3 font-serif text-[0.975rem] leading-relaxed text-muted">
          {excerpt(post.desc, 165)}
        </p>

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            <Link
              to={authorId ? `/profile/${authorId}` : '/'}
              className="flex min-w-0 items-center gap-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Avatar src={author?.profilePicture} name={authorName} size="xs" />
              <span className="truncate text-[13px] font-medium text-ink/80 transition hover:text-accent">
                {authorName}
              </span>
            </Link>
            <span
              className="flex shrink-0 items-center gap-1.5 text-xs text-muted"
              title={`${post.commentCount ?? 0} comments`}
            >
              <FiMessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="sr-only">Comments:</span>
              {post.commentCount ?? 0}
            </span>
          </div>
          <p className="mt-2.5 text-xs text-muted">
            {formatDate(post.createdAt)} <span aria-hidden="true">·</span>{' '}
            {getReadingTime(post.desc)} min read
          </p>
        </div>
      </div>
    </article>
  );
}
