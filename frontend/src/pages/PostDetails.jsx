import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  FiAlertCircle,
  FiArrowLeft,
  FiClock,
  FiEdit2,
  FiMessageCircle,
  FiTrash2,
} from 'react-icons/fi';
import Avatar from '../components/Avatar';
import Comment from '../components/Comment';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import { PostDetailsSkeleton } from '../components/Loader';
import PostCard from '../components/PostCard';
import StoryContent from '../components/StoryContent';
import { useUser } from '../context/UserContext';
import { useToast } from '../context/ToastContext';
import {
  fallbackToDefaultCover,
  getApiError,
  postApi,
  resolveImageUrl,
  userApi,
} from '../services/api';
import {
  formatDate,
  formatShortDate,
  getAuthor,
  getReadingTime,
  pluralize,
} from '../utils/format';

function wasEdited(post) {
  if (!post?.createdAt || !post?.updatedAt) return false;
  const created = new Date(post.createdAt).getTime();
  const updated = new Date(post.updatedAt).getTime();
  if (Number.isNaN(created) || Number.isNaN(updated)) return false;
  return updated - created > 60 * 1000;
}

function MetaDot() {
  return <span aria-hidden="true" className="inline-block h-1 w-1 rounded-full bg-muted/50" />;
}

export default function PostDetails() {
  const { id } = useParams();
  const { user } = useUser();
  const toast = useToast();
  const navigate = useNavigate();

  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${id}|${reloadKey}`;
  const [result, setResult] = useState({ key: '', post: null, error: '', status: 0 });

  const [extras, setExtras] = useState({ id: null, author: null, more: [] });
  const [commentCount, setCommentCount] = useState({ id: null, count: 0 });

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let active = true;
    const key = `${id}|${reloadKey}`;
    postApi
      .getById(id)
      .then(({ data }) => {
        if (!active) return;
        setResult({ key, post: data.post, error: '', status: 0 });
      })
      .catch((error) => {
        if (!active) return;
        const apiError = getApiError(error, 'Unable to load this story right now.');
        setResult({ key, post: null, error: apiError.message, status: apiError.status });
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const loading = result.key !== requestKey;
  const post = result.key === requestKey ? result.post : null;
  const error = result.key === requestKey ? result.error : '';
  const status = result.key === requestKey ? result.status : 0;

  const author = post ? getAuthor(post) : null;
  const authorId = author?._id ? String(author._id) : '';
  const postId = post?._id;

  // Secondary details (author bio + more stories) load after the story itself
  // and never block reading if they fail.
  useEffect(() => {
    if (!postId || !authorId) return undefined;
    let active = true;
    Promise.allSettled([
      userApi.getById(authorId),
      postApi.listByUser(authorId, { limit: 4, sort: 'latest' }),
    ]).then(([profileResult, postsResult]) => {
      if (!active) return;
      const profile =
        profileResult.status === 'fulfilled' ? profileResult.value.data.user : null;
      const posts =
        postsResult.status === 'fulfilled' && Array.isArray(postsResult.value.data.posts)
          ? postsResult.value.data.posts
          : [];
      setExtras({
        id: postId,
        author: profile,
        more: posts.filter((item) => item._id !== postId).slice(0, 3),
      });
    });
    return () => {
      active = false;
    };
  }, [postId, authorId]);

  const isOwner = Boolean(user && authorId && String(user._id) === authorId);
  const displayCount =
    commentCount.id === postId ? commentCount.count : post?.commentCount ?? 0;
  const showExtras = extras.id === postId;

  const handleDelete = async () => {
    if (!post || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await postApi.remove(post._id);
      setDeleteOpen(false);
      toast.success('Story deleted.');
      navigate('/my-blogs', { replace: true });
    } catch (deleteFailure) {
      const apiError = getApiError(deleteFailure, 'Unable to delete this story right now.');
      if (apiError.status === 404) {
        setDeleteOpen(false);
        toast.info('This story was already deleted.');
        navigate('/my-blogs', { replace: true });
        return;
      }
      setDeleteError(apiError.message);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <PostDetailsSkeleton />;
  }

  if (!post) {
    const missing = status === 404 || status === 400;
    return (
      <div className="container-site py-16 sm:py-24">
        <div className="mx-auto max-w-xl">
          {missing ? (
            <EmptyState
              title="We couldn't find that story"
              description="The story may have been removed by its author, or the link might have a typo. Plenty of other good reads are waiting on the home page."
              action={
                <Link to="/" className="btn btn-primary">
                  Explore stories
                </Link>
              }
            />
          ) : (
            <ErrorMessage
              title="We couldn't load this story"
              message={error}
              onRetry={() => setReloadKey((value) => value + 1)}
            />
          )}
        </div>
      </div>
    );
  }

  const authorName = author?.username || 'Unknown author';
  const publishedLabel = formatDate(post.createdAt);
  const edited = wasEdited(post);
  const readingTime = getReadingTime(post.desc);
  const categories = Array.isArray(post.categories) ? post.categories : [];

  return (
    <article className="animate-fade-up">
      <header className="container-site pt-8 sm:pt-12">
        <div className="mx-auto max-w-reading">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
            All stories
          </Link>

          {categories.length > 0 && (
            <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {categories.map((category) => (
                <Link
                  key={category}
                  to={`/?category=${encodeURIComponent(category)}`}
                  className="eyebrow transition hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  {category}
                </Link>
              ))}
            </div>
          )}

          <h1 className="mt-3.5 font-display text-[2.15rem] font-bold leading-[1.08] tracking-[-0.022em] text-ink sm:text-[2.9rem] lg:text-[3.25rem]">
            {post.title}
          </h1>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-y border-line py-4">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                to={authorId ? `/profile/${authorId}` : '/'}
                aria-label={`View ${authorName}'s profile`}
                className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <Avatar src={author?.profilePicture} name={authorName} size="lg" />
              </Link>
              <div className="min-w-0">
                <Link
                  to={authorId ? `/profile/${authorId}` : '/'}
                  className="block truncate text-[15px] font-semibold text-ink transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {authorName}
                </Link>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted">
                  <span>
                    <span className="sr-only">Published </span>
                    <time dateTime={post.createdAt}>{publishedLabel}</time>
                  </span>
                  <MetaDot />
                  <span className="inline-flex items-center gap-1">
                    <FiClock aria-hidden="true" className="h-3.5 w-3.5" />
                    {readingTime} min read
                  </span>
                  <MetaDot />
                  <a
                    href="#comments"
                    className="inline-flex items-center gap-1 rounded transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <FiMessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
                    {displayCount} {pluralize(displayCount, 'comment')}
                  </a>
                </p>
              </div>
            </div>

            {isOwner && (
              <div className="flex items-center gap-2">
                <Link to={`/edit-post/${post._id}`} className="btn btn-secondary btn-sm">
                  <FiEdit2 aria-hidden="true" className="h-3.5 w-3.5" />
                  Edit story
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError('');
                    setDeleteOpen(true);
                  }}
                  className="btn btn-danger-outline btn-sm"
                >
                  <FiTrash2 aria-hidden="true" className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>

          {edited && (
            <p className="mt-3 text-xs text-muted">
              Last updated <time dateTime={post.updatedAt}>{formatShortDate(post.updatedAt)}</time>
            </p>
          )}
        </div>
      </header>

      <div className="container-site mt-8 sm:mt-10">
        <figure className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-line bg-sand shadow-card sm:rounded-2xl">
          <img
            src={resolveImageUrl(post.photo)}
            alt={`Cover illustration for “${post.title}”`}
            onError={fallbackToDefaultCover}
            className="aspect-[16/9] w-full object-cover"
          />
        </figure>
      </div>

      <div className="container-site mt-10 sm:mt-14">
        <div className="mx-auto max-w-reading">
          <StoryContent text={post.desc} />

          {categories.length > 0 && (
            <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-line pt-6">
              <span className="mr-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                Filed under
              </span>
              {categories.map((category) => (
                <Link key={category} to={`/?category=${encodeURIComponent(category)}`} className="chip">
                  {category}
                </Link>
              ))}
            </div>
          )}

          <aside
            aria-label="About the author"
            className="mt-10 flex flex-col gap-5 rounded-xl border border-line bg-surface p-6 sm:flex-row sm:items-start sm:p-7"
          >
            <Link
              to={authorId ? `/profile/${authorId}` : '/'}
              className="shrink-0 self-start rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              aria-label={`View ${authorName}'s profile`}
            >
              <Avatar src={(showExtras && extras.author?.profilePicture) || author?.profilePicture} name={authorName} size="lg" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="eyebrow">Written by</p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.01em] text-ink">
                <Link
                  to={authorId ? `/profile/${authorId}` : '/'}
                  className="transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {authorName}
                </Link>
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {showExtras && extras.author?.bio
                  ? extras.author.bio
                  : showExtras && extras.author
                    ? `${authorName} hasn't added a bio yet — but there are ${extras.author.postCount || 0} ${pluralize(extras.author.postCount || 0, 'story', 'stories')} to discover.`
                    : 'Author on Inkora.'}
              </p>
              {authorId && (
                <Link to={`/profile/${authorId}`} className="link mt-3 inline-flex items-center gap-1.5 text-sm">
                  View profile
                </Link>
              )}
            </div>
          </aside>
        </div>
      </div>

      <div className="container-site mt-14 sm:mt-20">
        <div id="comments" className="mx-auto max-w-reading scroll-mt-28">
          <Comment
            key={post._id}
            postId={post._id}
            postAuthorId={authorId}
            initialCount={post.commentCount ?? 0}
            onCountChange={(count) => setCommentCount({ id: post._id, count })}
          />
        </div>
      </div>

      {showExtras && extras.more.length > 0 && (
        <section aria-labelledby="more-stories-heading" className="container-site mt-16 sm:mt-20">
          <div className="mb-6 flex items-end justify-between gap-4 border-t border-line pt-10">
            <div>
              <p className="eyebrow">Keep reading</p>
              <h2
                id="more-stories-heading"
                className="mt-1.5 font-display text-[1.8rem] font-bold tracking-[-0.015em] text-ink sm:text-[2.1rem]"
              >
                More from {authorName}
              </h2>
            </div>
            {authorId && (
              <Link to={`/profile/${authorId}`} className="link hidden text-sm sm:inline-flex">
                All stories
              </Link>
            )}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {extras.more.map((item) => (
              <PostCard key={item._id} post={item} />
            ))}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this story?"
        description={`“${post.title}” will be permanently removed along with all ${displayCount} ${pluralize(displayCount, 'comment')}. This action cannot be undone.`}
        confirmLabel="Delete story"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteOpen(false);
            setDeleteError('');
          }
        }}
      >
        {deleteError && (
          <p role="alert" className="field-error mt-0">
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </article>
  );
}
