import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiCheckCircle, FiLogOut } from 'react-icons/fi';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { useUser } from '../context/UserContext';
import { useToast } from '../context/ToastContext';

export default function LogOut() {
  const { user, initializing, logout } = useUser();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (initializing) {
    return <Loader label="Checking your session…" />;
  }

  if (!user) {
    return (
      <div className="container-site py-16 sm:py-24">
        <div className="mx-auto max-w-xl">
          <EmptyState
            icon={FiCheckCircle}
            title="You're already logged out"
            description="Your session has ended. Log in again whenever you're ready to write or join the conversation."
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Link to="/" className="btn btn-secondary">
                  Back to home
                </Link>
                <Link to="/login" className="btn btn-primary">
                  Log in
                </Link>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await logout();
      toast.info('You have been logged out.');
      navigate('/', { replace: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-site py-12 sm:py-20">
      <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-7 text-center shadow-card sm:p-10">
        <Avatar
          src={user.profilePicture}
          name={user.username}
          size="xl"
          className="border-4 border-surface shadow-card"
        />
        <p className="eyebrow mt-6">See you soon</p>
        <h1 className="mt-2.5 font-display text-[2rem] font-bold leading-tight tracking-[-0.02em] text-ink">
          Log out of Inkora?
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          You&apos;re signed in as <span className="font-semibold text-ink">{user.username}</span>. Your
          stories stay published and you can log back in at any time.
        </p>
        <div className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
          <Link to="/" className="btn btn-secondary">
            Stay signed in
          </Link>
          <button type="button" onClick={handleLogout} disabled={busy} className="btn btn-primary">
            {busy ? (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden="true"
              />
            ) : (
              <FiLogOut aria-hidden="true" className="h-4 w-4" />
            )}
            {busy ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </div>
    </div>
  );
}
