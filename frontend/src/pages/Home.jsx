import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiArrowRight, FiClock, FiEdit3, FiMessageCircle, FiSearch, FiX } from 'react-icons/fi';
import { fallbackToDefaultCover, getApiError, postApi, resolveImageUrl } from '../services/api';
import { excerpt, formatDate, getAuthor, getReadingTime, pluralize } from '../utils/format';
import { CATEGORIES, LIMITS } from '../utils/validation';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import HomePosts from '../components/HomePosts';
import { FeaturedSkeleton } from '../components/Loader';

const PAGE_SIZE = 10;

function FeaturedPost({ post }) {
  const author = getAuthor(post);
  const authorId = author?._id;
  const authorName = author?.username || 'Unknown author';
  const to = `/posts/${post._id}`;

  return (
    <article
      data-testid="featured-story"
      className="group grid overflow-hidden rounded-2xl border border-line bg-surface transition duration-200 hover:border-ink/15 hover:shadow-card lg:grid-cols-[1.06fr_0.94fr]"
    >
      {/* The cover is matted on sand inside its column so the full 16:9 artwork
          (including its edge lettering) is always visible without cropping. */}
      <Link
        to={to}
        tabIndex={-1}
        aria-hidden="true"
        className="relative flex items-center justify-center overflow-hidden bg-sand p-5 sm:p-8 lg:p-10"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full border border-accent/10"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full bg-accent-soft/60"
        />
        <img
          src={resolveImageUrl(post.photo)}
          alt=""
          onError={fallbackToDefaultCover}
          className="relative aspect-video w-full rounded-lg border border-ink/10 object-cover shadow-card transition duration-700 ease-out group-hover:scale-[1.02]"
        />
      </Link>

      <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-11">
        <div className="flex items-center gap-3">
          <span className="eyebrow">Featured story</span>
          <span className="h-px w-8 bg-accent" aria-hidden="true" />
        </div>

        <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1">
          {(post.categories || []).map((category) => (
            <Link
              key={category}
              to={`/?category=${encodeURIComponent(category)}`}
              className="eyebrow text-ink/55 transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {category}
            </Link>
          ))}
        </div>

        <h2 className="mt-3 font-display text-[1.9rem] font-bold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[2.3rem] lg:text-[2.6rem]">
          <Link
            to={to}
            className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-surface"
          >
            {post.title}
          </Link>
        </h2>

        <p className="mt-4 line-clamp-3 font-serif text-[1.02rem] leading-relaxed text-muted sm:text-[1.08rem]">
          {excerpt(post.desc, 215)}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-sm text-muted">
          <Link
            to={authorId ? `/profile/${authorId}` : '/'}
            className="flex items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Avatar src={author?.profilePicture} name={authorName} size="sm" />
            <span className="font-medium text-ink/85 transition hover:text-accent">{authorName}</span>
          </Link>
          <span className="hidden h-1 w-1 rounded-full bg-muted/50 sm:inline-block" aria-hidden="true" />
          <span>{formatDate(post.createdAt)}</span>
          <span className="hidden h-1 w-1 rounded-full bg-muted/50 sm:inline-block" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5">
            <FiClock aria-hidden="true" className="h-3.5 w-3.5" />
            {getReadingTime(post.desc)} min read
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FiMessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
            <span>
              <span className="sr-only">Comments: </span>
              {post.commentCount ?? 0}
            </span>
          </span>
        </div>

        <div className="mt-7">
          <Link to={to} className="btn btn-primary">
            Read the story
            <FiArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = (searchParams.get('search') || '').trim().slice(0, LIMITS.searchMax);
  const category = (searchParams.get('category') || '').trim();
  const pageParam = searchParams.get('page');
  const parsedPage = pageParam && /^\d+$/.test(pageParam) ? Number(pageParam) : 1;
  const page = parsedPage >= 1 && parsedPage <= 100000 ? parsedPage : 1;
  const isFiltered = Boolean(search || category);
  // An unknown ?category= value is treated as an empty result locally instead
  // of sending an invalid request the API would reject.
  const unknownCategory = Boolean(category && !CATEGORIES.includes(category));

  const [refreshKey, setRefreshKey] = useState(0);
  const requestKey = `${page}|${search}|${category}|${refreshKey}`;
  const [result, setResult] = useState({ key: '', posts: [], pagination: null, error: '' });

  useEffect(() => {
    // Unknown topics are handled locally (empty state), so skip the request.
    if (unknownCategory) return undefined;
    let active = true;
    const key = `${page}|${search}|${category}|${refreshKey}`;

    const params = { page, limit: PAGE_SIZE, sort: 'latest' };
    if (search) params.search = search;
    if (category) params.category = category;

    postApi
      .list(params)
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
          error: getApiError(error, 'Unable to load stories right now.').message,
        });
      });

    return () => {
      active = false;
    };
  }, [page, search, category, refreshKey, unknownCategory]);

  const loading = !unknownCategory && result.key !== requestKey;
  const posts = unknownCategory ? [] : loading ? [] : result.posts;
  const pagination = unknownCategory
    ? { page: 1, limit: PAGE_SIZE, total: 0, pages: 0 }
    : loading
      ? null
      : result.pagination;
  const error = unknownCategory || loading ? '' : result.error;

  const updateParams = (updates, { resetPage = true } = {}) => {
    const next = new URLSearchParams(searchParams);
    if (resetPage) next.delete('page');
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '') next.delete(key);
      else next.set(key, String(value));
    });
    setSearchParams(next);
  };

  const handlePageChange = (nextPage) => {
    updateParams({ page: nextPage > 1 ? nextPage : null }, { resetPage: false });
  };

  const clearFilters = () => setSearchParams(new URLSearchParams());

  const total = pagination?.total ?? 0;

  const searchEmptyState = unknownCategory && !search ? (
    <EmptyState
      icon={FiSearch}
      title={`Unknown topic “${category}”`}
      description="That topic isn't part of Inkora's list. Pick a topic from the chips above or clear the filter to keep reading."
      action={
        <button type="button" onClick={clearFilters} className="btn btn-primary">
          Clear filters
        </button>
      }
    />
  ) : (
    <EmptyState
      icon={FiSearch}
      title={search ? `No stories found for “${search}”` : `No stories in ${category || 'this topic'} yet`}
      description={
        search
          ? 'Try a shorter phrase, check the spelling, or explore another topic from the list above.'
          : 'Be the first to publish a story on this topic and start the collection.'
      }
      action={
        <div className="flex flex-wrap justify-center gap-2.5">
          <button type="button" onClick={clearFilters} className="btn btn-secondary">
            Clear filters
          </button>
          <Link to="/create-post" className="btn btn-primary">
            <FiEdit3 aria-hidden="true" className="h-4 w-4" />
            Write a story
          </Link>
        </div>
      }
    />
  );

  const outOfRangeState = (
    <EmptyState
      icon={FiSearch}
      title="Nothing on this page"
      description={`There are ${total} ${pluralize(total, 'story', 'stories')} in total. Head back to the first page to keep reading.`}
      action={
        <button type="button" onClick={() => updateParams({ page: null }, { resetPage: false })} className="btn btn-primary">
          Back to page 1
        </button>
      }
    />
  );

  const renderUnfiltered = () => {
    if (page === 1) {
      if (posts.length === 0) {
        return (
          <EmptyState
            icon={FiEdit3}
            title="The first page is still blank"
            description="No stories have been published yet. Be the first to share an idea with the Inkora community."
            action={
              <Link to="/create-post" className="btn btn-primary">
                <FiEdit3 aria-hidden="true" className="h-4 w-4" />
                Write the first story
              </Link>
            }
          />
        );
      }

      const [featured, ...rest] = posts;

      return (
        <>
          <FeaturedPost post={featured} />

          {rest.length > 0 && (
            <div className="mt-14 sm:mt-20">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">Fresh from the desk</p>
                  <h2 className="mt-1.5 font-display text-[1.9rem] font-bold tracking-[-0.02em] text-ink sm:text-[2.2rem]">
                    Latest stories
                  </h2>
                </div>
                <p className="hidden text-sm text-muted sm:block">
                  {total} {pluralize(total, 'story', 'stories')}
                </p>
              </div>
              <HomePosts posts={rest} />
            </div>
          )}

          {pagination && pagination.pages > 1 && (
            <HomePosts
              posts={[]}
              pagination={pagination}
              onPageChange={handlePageChange}
              className="mt-12"
            />
          )}

          <section className="mt-16 sm:mt-20">
            <div className="relative overflow-hidden rounded-2xl border border-line bg-sand px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-accent/20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-12 h-52 w-52 rounded-full bg-accent-soft/70"
              />
              <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-xl">
                  <p className="eyebrow">Your turn</p>
                  <h2 className="mt-2.5 font-display text-[2rem] font-bold leading-[1.12] tracking-[-0.02em] text-ink sm:text-[2.4rem]">
                    Have an idea worth sharing?
                  </h2>
                  <p className="mt-3 font-serif text-[1.05rem] leading-relaxed text-ink/70">
                    Open the writing room, add a cover and a few topics, and publish when it feels right.
                  </p>
                </div>
                <Link to="/create-post" className="btn btn-primary btn-lg shrink-0">
                  <FiEdit3 aria-hidden="true" className="h-4 w-4" />
                  Start writing
                </Link>
              </div>
            </div>
          </section>
        </>
      );
    }

    return (
      <>
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Fresh from the desk</p>
            <h2 className="mt-1.5 font-display text-[1.9rem] font-bold tracking-[-0.02em] text-ink sm:text-[2.2rem]">
              Latest stories
            </h2>
          </div>
          {pagination && (
            <p className="hidden text-sm text-muted sm:block">
              Page {pagination.page} of {pagination.pages}
            </p>
          )}
        </div>
        <HomePosts
          posts={posts}
          emptyState={outOfRangeState}
          pagination={pagination}
          onPageChange={handlePageChange}
        />
      </>
    );
  };

  return (
    <>
      {!isFiltered && (
        <section className="border-b border-line">
          <div className="container-site py-12 sm:py-16 lg:py-20">
            <div className="grid items-end gap-10 lg:grid-cols-[1.2fr_0.8fr]">
              <div>
                <p className="eyebrow flex items-center gap-2.5">
                  <span className="inline-block h-px w-8 bg-accent" aria-hidden="true" />
                  An independent journal of ideas
                </p>
                <h1 className="mt-5 font-display text-[2.85rem] font-bold leading-[0.98] tracking-[-0.025em] text-ink sm:text-6xl lg:text-[4.5rem]">
                  Ideas worth <em className="italic text-accent">sharing</em>.
                </h1>
                <p className="mt-6 max-w-xl font-serif text-[1.1rem] leading-relaxed text-muted sm:text-[1.2rem]">
                  Essays and field notes on technology, design, science and the craft of living well —
                  written by people who care about the details.
                </p>
              </div>
              <div className="hidden border-l border-line pl-8 lg:block">
                <p className="font-display text-[1.7rem] font-bold leading-[1.25] tracking-[-0.015em] text-ink">
                  “Read slowly. Write honestly. Share generously.”
                </p>
                <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                  The Inkora editorial desk
                </p>
                <p className="mt-3 font-serif text-[0.95rem] leading-relaxed text-muted">
                  Sixteen essays across eight topics, plus room for yours.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="border-b border-line">
        <div
          className="container-site no-scrollbar flex items-center gap-2 overflow-x-auto py-3.5"
          role="group"
          aria-label="Browse by topic"
        >
          <button
            type="button"
            onClick={() => updateParams({ category: null })}
            aria-pressed={!category}
            className={`chip shrink-0 ${!category ? 'chip-active' : ''}`}
          >
            All stories
          </button>
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => updateParams({ category: item })}
              aria-pressed={category === item}
              className={`chip shrink-0 ${category === item ? 'chip-active' : ''}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="container-site py-10 sm:py-14 lg:py-16">
        {isFiltered && (
          <div className="mb-8 flex flex-col gap-4 border-b border-line pb-8 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="eyebrow">{search ? 'Search' : 'Topic'}</p>
              <h1 className="mt-2 break-words font-display text-[2rem] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[2.5rem]">
                {search ? (
                  <>
                    Results for <span className="italic text-accent">“{search}”</span>
                  </>
                ) : (
                  category
                )}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {loading
                  ? 'Searching the journal…'
                  : error
                    ? 'We could not load these stories.'
                    : `${total} ${pluralize(total, 'story', 'stories')}${category && search ? ` in ${category}` : ''}${category && !search && !CATEGORIES.includes(category) ? ' — unknown topic' : ''}`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {category && search && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => updateParams({ category: null })}
                >
                  <FiX aria-hidden="true" className="h-3.5 w-3.5" />
                  Remove topic
                </button>
              )}
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                <FiX aria-hidden="true" className="h-3.5 w-3.5" />
                Clear {search ? 'search' : 'filter'}
              </button>
            </div>
          </div>
        )}

        {loading &&
          (isFiltered ? (
            <HomePosts loading skeletonCount={6} />
          ) : (
            <div>
              <FeaturedSkeleton />
              <div className="mt-14 space-y-6">
                <div className="space-y-2.5">
                  <div className="h-3 w-28 animate-pulse rounded bg-line/70" aria-hidden="true" />
                  <div className="h-8 w-52 animate-pulse rounded bg-line/70" aria-hidden="true" />
                </div>
                <HomePosts loading skeletonCount={9} />
              </div>
            </div>
          ))}

        {!loading && error && (
          <ErrorMessage
            title="We couldn't load the stories"
            message={error}
            onRetry={() => setRefreshKey((value) => value + 1)}
          />
        )}

        {!loading && !error && isFiltered && (
          <HomePosts
            posts={posts}
            emptyState={searchEmptyState}
            pagination={pagination}
            onPageChange={handlePageChange}
          />
        )}

        {!loading && !error && !isFiltered && renderUnfiltered()}
      </div>
    </>
  );
}
