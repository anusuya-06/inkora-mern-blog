import ErrorMessage from './ErrorMessage';
import Pagination from './Pagination';
import PostCard from './PostCard';
import { PostGridSkeleton } from './Loader';

/**
 * Responsive grid of story cards with loading, error and empty states plus
 * optional pagination. Shared by Home, Profile and any future listing page.
 */
export default function HomePosts({
  posts = [],
  loading = false,
  error = '',
  onRetry,
  emptyState = null,
  pagination = null,
  onPageChange,
  columns = 3,
  skeletonCount = 6,
  className = '',
}) {
  if (loading) {
    return <PostGridSkeleton count={skeletonCount} columns={columns} />;
  }

  if (error) {
    return <ErrorMessage title="We couldn't load these stories" message={error} onRetry={onRetry} />;
  }

  const showPagination = Boolean(pagination && onPageChange && pagination.pages > 1);

  // A grid can be empty because the current page is out of range or because a
  // filter has no matches; in both cases callers pass the state to show.
  if (!posts.length && emptyState) {
    return emptyState;
  }

  if (!posts.length && !showPagination) {
    return null;
  }

  const gridClass = columns === 2 ? 'grid gap-6 sm:grid-cols-2' : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className={className}>
      {posts.length > 0 && (
        <div className={gridClass}>
          {posts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
      )}
      {showPagination && (
        <Pagination
          page={pagination.page}
          pages={pagination.pages}
          onChange={onPageChange}
          className="mt-10 sm:mt-12"
        />
      )}
    </div>
  );
}
