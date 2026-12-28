import { Link } from 'react-router-dom';
import { FiFeather } from 'react-icons/fi';
import { useUser } from '../context/UserContext';

const TOPICS = ['Technology', 'Artificial Intelligence', 'Web Development', 'Design', 'Science'];

export default function Footer() {
  const { user } = useUser();

  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="container-site grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_0.8fr_1fr] lg:gap-12">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            aria-label="Inkora — home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent text-white">
              <FiFeather aria-hidden="true" className="h-[18px] w-[18px]" />
            </span>
            <span className="font-display text-[26px] font-bold leading-none tracking-[-0.02em] text-ink">
              Inkora<span className="text-accent">.</span>
            </span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            An independent journal for ideas worth sharing — thoughtful writing on technology,
            design, science and everyday life.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-ink">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>
              <Link to="/" className="transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                Home
              </Link>
            </li>
            <li>
              <Link to="/create-post" className="transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                Write a story
              </Link>
            </li>
            <li>
              <Link to={user ? '/my-blogs' : '/login'} className="transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                My Blogs
              </Link>
            </li>
            <li>
              <Link
                to={user ? `/profile/${user._id}` : '/register'}
                className="transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {user ? 'Profile' : 'Create account'}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-ink">Topics</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {TOPICS.map((topic) => (
              <li key={topic}>
                <Link
                  to={`/?category=${encodeURIComponent(topic)}`}
                  className="transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {topic}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-site flex flex-col items-center justify-between gap-2 py-4 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} Inkora. Ideas worth sharing.</p>
          <p>Built with MongoDB, Express, React and Node.js — the MERN stack.</p>
        </div>
      </div>
    </footer>
  );
}
