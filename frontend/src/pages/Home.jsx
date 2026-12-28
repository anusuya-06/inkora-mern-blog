import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiEdit3, FiSearch, FiX } from 'react-icons/fi';
import { getApiError, postApi } from '../services/api';
import { pluralize } from '../utils/format';
import { CATEGORIES, LIMITS } from '../utils/validation';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import HomePosts from '../components/HomePosts';

const PAGE_SIZE = 10;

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
    if (page === 1 && posts.length === 0) {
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

    return (
      <>
        {posts.length > 0 && (
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="text-sm text-muted">
              {total} {pluralize(total, 'story', 'stories')}
            </p>
            {pagination && pagination.pages > 1 && (
              <p className="text-sm text-muted">
                Page {pagination.page} of {pagination.pages}
              </p>
            )}
          </div>
        )}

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
        <section className="container-site pt-8 sm:pt-10">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">Latest stories</h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted">
            Essays and notes on technology, design, science and everyday life, written by the Inkora community.
          </p>
        </section>
      )}

      <div className="mt-6 border-y border-line">
        <div
          className="container-site no-scrollbar flex items-center gap-2 overflow-x-auto py-3"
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

      <div className="container-site py-8 sm:py-10">
        {isFiltered && (
          <div className="mb-6 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="break-words text-2xl font-bold text-ink sm:text-3xl">
                {search ? `Results for “${search}”` : category}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {loading
                  ? 'Loading stories…'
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

        {loading && <HomePosts loading skeletonCount={isFiltered ? 6 : 9} />}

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
