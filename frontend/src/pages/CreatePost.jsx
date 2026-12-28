import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiEdit3 } from 'react-icons/fi';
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
        <div className="mb-8 sm:mb-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to stories
          </Link>
          <p className="eyebrow mt-6 flex items-center gap-2.5">
            <FiEdit3 aria-hidden="true" className="h-3.5 w-3.5" />
            The writing room
          </p>
          <h1 className="mt-3 font-display text-[2.2rem] font-bold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.9rem]">
            Write a new <em className="italic text-accent">story</em>
          </h1>
          <p className="mt-3 max-w-2xl font-serif text-[1.05rem] leading-relaxed text-muted">
            Start with one clear idea. Give it a title that earns attention, a cover that sets the
            mood and a few topics so the right readers can find it.
          </p>
        </div>

        <PostForm mode="create" onSubmit={handleCreate} cancelTo="/" submitLabel="Publish story" />
      </div>
    </div>
  );
}
