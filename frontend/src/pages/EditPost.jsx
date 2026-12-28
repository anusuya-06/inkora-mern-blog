import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiEdit3, FiLock } from 'react-icons/fi';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import Loader from '../components/Loader';
import PostForm from '../components/PostForm';
import { useUser } from '../context/UserContext';
import { useToast } from '../context/ToastContext';
import { getApiError, postApi } from '../services/api';
import { getAuthor } from '../utils/format';

export default function EditPost() {
  const { id } = useParams();
  const { user } = useUser();
  const toast = useToast();
  const navigate = useNavigate();

  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${id}|${reloadKey}`;
  const [result, setResult] = useState({ key: '', post: null, error: '', status: 0 });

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

  const handleUpdate = async (payload) => {
    const { data } = await postApi.update(id, payload);
    toast.success('Your changes have been saved.');
    navigate(`/posts/${data.post._id}`);
  };

  if (loading) {
    return <Loader label="Opening your story…" />;
  }

  if (!post) {
    const missing = status === 404 || status === 400;
    return (
      <div className="container-site py-16 sm:py-20">
        <div className="mx-auto max-w-xl">
          {missing ? (
            <EmptyState
              icon={FiEdit3}
              title="Story not found"
              description="This story may have been deleted or the link is no longer valid."
              action={
                <Link to="/my-blogs" className="btn btn-primary">
                  Back to My Blogs
                </Link>
              }
            />
          ) : (
            <ErrorMessage
              title="We couldn't open this story"
              message={error}
              onRetry={() => setReloadKey((value) => value + 1)}
            />
          )}
        </div>
      </div>
    );
  }

  const author = getAuthor(post);
  const authorId = author?._id ? String(author._id) : '';
  const isOwner = Boolean(user && authorId && String(user._id) === authorId);

  if (!isOwner) {
    return (
      <div className="container-site py-16 sm:py-20">
        <div className="mx-auto max-w-xl">
          <EmptyState
            icon={FiLock}
            title="You can only edit your own stories"
            description={`“${post.title}” was written by ${author?.username || 'another author'}. You can read it, leave a comment or write something of your own.`}
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Link to={`/posts/${post._id}`} className="btn btn-secondary">
                  Read the story
                </Link>
                <Link to="/create-post" className="btn btn-primary">
                  Write your own
                </Link>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="container-site py-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 sm:mb-10">
          <Link
            to={`/posts/${post._id}`}
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to story
          </Link>
          <p className="eyebrow mt-6 flex items-center gap-2.5">
            <FiEdit3 aria-hidden="true" className="h-3.5 w-3.5" />
            Editing
          </p>
          <h1 className="mt-3 font-display text-[2.2rem] font-bold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.9rem]">
            Polish your <em className="italic text-accent">story</em>
          </h1>
          <p className="mt-3 max-w-2xl font-serif text-[1.05rem] leading-relaxed text-muted">
            Refine the title, swap the cover or tighten a paragraph. Your original publish date and
            comments stay exactly as they are.
          </p>
        </div>

        <PostForm
          mode="edit"
          initialValues={{
            title: post.title || '',
            desc: post.desc || '',
            categories: Array.isArray(post.categories) ? post.categories : [],
            photo: post.photo || '',
          }}
          onSubmit={handleUpdate}
          cancelTo={`/posts/${post._id}`}
          cancelLabel="Cancel"
          submitLabel="Save changes"
        />
      </div>
    </div>
  );
}
