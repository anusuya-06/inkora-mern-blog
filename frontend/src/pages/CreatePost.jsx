import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import PostForm from '../components/PostForm';
import { useToast } from '../context/ToastContext';
import { postApi } from '../services/api';

export default function CreatePost() {
  const toast = useToast();
  const navigate = useNavigate();

  const handleCreate = async (payload) => {
    const { data } = await postApi.create(payload);
    toast.success('Your story is live. Share it with the world!');
    navigate(`/posts/${data.post._id}`);
  };

  return (
    <div className="container-site py-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to stories
          </Link>
          <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">Write a new story</h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
            Start with one clear idea. Give it a title, a cover image and a few topics so readers can find it.
          </p>
        </div>

        <PostForm mode="create" onSubmit={handleCreate} cancelTo="/" submitLabel="Publish story" />
      </div>
    </div>
  );
}
