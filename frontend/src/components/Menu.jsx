import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiChevronDown, FiFileText, FiLogOut, FiUser } from 'react-icons/fi';
import { useUser } from '../context/UserContext';
import { useToast } from '../context/ToastContext';
import Avatar from './Avatar';

function MenuLink({ to, icon: Icon, label, onSelect }) {
  return (
    <Link
      to={to}
      role="menuitem"
      onClick={onSelect}
      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-ink transition hover:bg-sand focus-visible:bg-sand focus-visible:outline-none"
    >
      <Icon aria-hidden="true" className="h-4 w-4 text-muted" />
      {label}
    </Link>
  );
}

/** Avatar button + dropdown with Profile, My Blogs and Log out. */
export default function Menu() {
  const { user, logout } = useUser();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    const firstItem = menuRef.current?.querySelector('[role="menuitem"]');
    firstItem?.focus();

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const handleMenuKeys = (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]:not([disabled])') || []);
    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement);
    let nextIndex = 0;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % items.length;
    else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === 'End') nextIndex = items.length - 1;
    items[nextIndex].focus();
  };

  const handleLogout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await logout();
      setOpen(false);
      toast.info('You have been logged out.');
      navigate('/');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.username}`}
        className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-2 transition hover:border-ink/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      >
        <Avatar src={user.profilePicture} name={user.username} size="sm" />
        <span className="hidden max-w-[110px] truncate text-sm font-medium text-ink xl:block">{user.username}</span>
        <FiChevronDown
          aria-hidden="true"
          className={`h-4 w-4 text-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Account"
          onKeyDown={handleMenuKeys}
          className="animate-fade-up absolute right-0 z-50 mt-2 w-64 rounded-xl border border-line bg-surface p-1.5 shadow-lift"
        >
          <div className="border-b border-line px-3 pb-3 pt-2">
            <p className="truncate text-sm font-semibold text-ink">{user.username}</p>
            <p className="mt-0.5 truncate text-xs text-muted">{user.email}</p>
          </div>
          <div className="space-y-0.5 pt-1.5">
            <MenuLink to={`/profile/${user._id}`} icon={FiUser} label="Profile" onSelect={() => setOpen(false)} />
            <MenuLink to="/my-blogs" icon={FiFileText} label="My Blogs" onSelect={() => setOpen(false)} />
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              disabled={busy}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-danger transition hover:bg-danger-soft focus-visible:bg-danger-soft focus-visible:outline-none disabled:opacity-60"
            >
              <FiLogOut aria-hidden="true" className="h-4 w-4" />
              {busy ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
