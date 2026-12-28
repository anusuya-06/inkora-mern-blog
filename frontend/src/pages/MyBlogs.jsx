import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAlertCircle,
  FiEdit2,
  FiEdit3,
  FiEye,
  FiFileText,
  FiMessageCircle,
  FiTrash2,
} from 'react-icons/fi';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import { ListSkeleton } from '../components/Loader';
import Pagination from '../components/Pagination';
import { useUser } from '../context/UserContext';
import { useToast } from '../context/ToastContext';
import { fallbackToDefaultCover, getApiError, postApi, resolveImageUrl } from '../services/api';
import { excerpt, formatDate, getReadingTime, pluralize } from '../utils/format';

const PAGE_SIZE = 6;

function MyBlogRow({ post, onRequestDelete }) {
  const to = `/posts/${post._id}`;
  const commentCount = post.commentCount ?? 0;

  return (
    <article className="card flex flex-col gap-4 p-4 transition hover:border-ink/15 hover:shadow-card sm:flex-row sm:gap-5 sm:p-5">
      <Link
        to={to}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block h-40 w-full shrink-0 overflow-hidden rounded-lg bg-sand sm:h-28 sm:w-44 md:h-32 md:w-52"
      >
        <img
          src={resolveImageUrl(post.photo)}
          alt=""
          loading="lazy"
          onError={fallbackToDefaultCover}
          className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {(post.categories || []).slice(0, 3).map((category) => (
            <Link
              key={category}
              to={`/?category=${encodeURIComponent(category)}`}
              className="eyebrow transition hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {category}
            </Link>
          ))}
        </div>

        <h2 className="mt-1.5 font-display text-[1.3rem] font-bold leading-snug tracking-[-0.01em] text-ink sm:text-[1.4rem]">
          <Link
            to={to}
            className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            {post.title}
          </Link>
        </h2>

        <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
          <span>
            <span className="sr-only">Published </span>
            <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
          </span>
          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-muted/50" />
          <span>{getReadingTime(post.desc)} min read</span>
          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-muted/50" />
          <span className="inline-flex items-center gap-1">
            <FiMessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
            {commentCount} {pluralize(commentCount, 'comment')}
          </span>
        </p>

        <p className="mt-2 hidden line-clamp-2 font-serif text-[0.95rem] leading-relaxed text-muted md:block">
          {excerpt(post.desc, 180)}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-2 sm:mt-auto sm:pt-3">
          <Link to={to} className="btn btn-secondary btn-sm">
            <FiEye aria-hidden="true" className="h-3.5 w-3.5" />
            View
          </Link>
          <Link to={`/edit-post/${post._id}`} className="btn btn-secondary btn-sm">
            <FiEdit2 aria-hidden="true" className="h-3.5 w-3.5" />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => onRequestDelete(post)}
            className="btn btn-danger-outline btn-sm"
          >
            <FiTrash2 aria-hidden="true" className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

export default function MyBlogs() {
  const { user } = useUser();
  const toast = useToast();
  const userId = user?._id;

  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${userId}|${page}|${reloadKey}`;
  const [result, setResult] = useState({ key: '', posts: [], pagination: null, error: '' });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    const key = `${userId}|${page}|${reloadKey}`;
    postApi
      .listByUser(userId, { page, limit: PAGE_SIZE, sort: 'latest' })
      .then(({ data }) => {
        if (!active) return;
        setResult({
          key,
          posts: Array.isArray(data.posts) ? data.posts : [],
          pagination: data.pagination || null,
          error: '',
        });
      })
      .catch((error) => {
        if (!active) return;
        setResult({
          key,
          posts: [],
          pagination: null,
          error: getApiError(error, 'Unable to load your stories right now.').message,
        });
      });
    return () => {
      active = false;
    };
  }, [userId, page, reloadKey]);

  const loading = result.key !== requestKey;
  const posts = loading ? [] : result.posts;
  const pagination = loading ? null : result.pagination;
  const error = loading ? '' : result.error;
  const total = pagination?.total ?? 0;

  const openDelete = (post) => {
    setDeleteError('');
    setDeleteTarget(post);
  };

  const closeDelete = () => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteError('');
  };

  const removeFromList = (target) => {
    setResult((previous) => {
      if (previous.key !== requestKey) return previous;
      const remaining = previous.posts.filter((item) => item._id !== target._id);
      const previousTotal = previous.pagination?.total ?? previous.posts.length;
      const nextTotal = Math.max(0, previousTotal - 1);
      const limit = previous.pagination?.limit || PAGE_SIZE;
      return {
        ...previous,
        posts: remaining,
        pagination: previous.pagination
          ? {
              ...previous.pagination,
              total: nextTotal,
              pages: Math.ceil(nextTotal / limit),
            }
          : null,
      };
    });
    // If the last row on a later page was removed, step back one page.
    if (posts.length === 1 && page > 1) {
      setPage((current) => Math.max(1, current - 1));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await postApi.remove(deleteTarget._id);
      removeFromList(deleteTarget);
      setDeleteTarget(null);
      toast.success('Story deleted.');
    } catch (failure) {
      const apiError = getApiError(failure, 'Unable to delete this story right now.');
      if (apiError.status === 404) {
        removeFromList(deleteTarget);
        setDeleteTarget(null);
        toast.info('That story had already been deleted.');
      } else {
        setDeleteError(apiError.message);
      }
    } finally {
      setDeleting(false);
    }
  };

  const targetComments = deleteTarget?.commentCount ?? 0;

  return (
    <div className="container-site py-8 sm:py-12">
      <div className="mb-8 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow flex items-center gap-2.5">
            <FiFileText aria-hidden="true" className="h-3.5 w-3.5" />
            Your desk
          </p>
          <h1 className="mt-3 font-display text-[2.2rem] font-bold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.9rem]">
            My <em className="italic text-accent">Blogs</em>
          </h1>
          <p className="mt-3 max-w-xl font-serif text-[1.05rem] leading-relaxed text-muted">
            Every story you&apos;ve published, in one place. Revisit, refine or remove them whenever
            you like.
          </p>
        </div>
        <Link to="/create-post" className="btn btn-primary btn-lg shrink-0 self-start sm:self-auto">
          <FiEdit3 aria-hidden="true" className="h-4 w-4" />
          Write a new story
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-line py-4">
        <p className="text-sm text-muted">
          {loading ? (
            'Loading your stories…'
          ) : error ? (
            'Your stories could not be loaded.'
          ) : (
            <>
              <span className="font-semibold text-ink">{total}</span>{' '}
              {pluralize(total, 'story', 'stories')} published
              {pagination && pagination.pages > 1 && (
                <span className="text-muted">
                  {' '}
                  · Page {pagination.page} of {pagination.pages}
                </span>
              )}
            </>
          )}
        </p>
        <Link
          to={userId ? `/profile/${userId}` : '/profile'}
          className="link text-sm"
        >
          View public profile
        </Link>
      </div>

      {loading && <ListSkeleton rows={3} />}

      {!loading && error && (
        <ErrorMessage
          title="We couldn't load your stories"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
        />
      )}

      {!loading && !error && posts.length === 0 && (
        <EmptyState
          icon={FiEdit3}
          title="No stories yet"
          description="You haven't published anything on Inkora. Start with a title and one honest paragraph — you can always edit it later."
          action={
            <Link to="/create-post" className="btn btn-primary">
              <FiEdit3 aria-hidden="true" className="h-4 w-4" />
              Write your first story
            </Link>
          }
        />
      )}

      {!loading && !error && posts.length > 0 && (
        <>
          <div className="space-y-4">
            {posts.map((post) => (
              <MyBlogRow key={post._id} post={post} onRequestDelete={openDelete} />
            ))}
          </div>
          {pagination && (
            <Pagination
              page={pagination.page}
              pages={pagination.pages}
              onChange={(nextPage) => setPage(nextPage)}
              className="mt-10"
            />
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this story?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” will be permanently removed along with its ${targetComments} ${pluralize(targetComments, 'comment')}. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete story"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={closeDelete}
      >
        {deleteError && (
          <p role="alert" className="field-error mt-0">
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
