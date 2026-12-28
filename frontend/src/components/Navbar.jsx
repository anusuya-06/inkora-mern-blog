import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  FiEdit3,
  FiFeather,
  FiFileText,
  FiHome,
  FiLogOut,
  FiMenu,
  FiSearch,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { useUser } from '../context/UserContext';
import { useToast } from '../context/ToastContext';
import { LIMITS } from '../utils/validation';
import Avatar from './Avatar';
import Menu from './Menu';

function NavbarSearch({ initialValue = '', onSearch, autoFocus = false, inputId = 'navbar-search' }) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch(value.trim());
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="relative w-full">
      <label htmlFor={inputId} className="sr-only">
        Search stories
      </label>
      <FiSearch
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
      />
      <input
        id={inputId}
        type="search"
        name="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={LIMITS.searchMax}
        placeholder="Search stories…"
        autoComplete="off"
        autoFocus={autoFocus}
        className="h-10 w-full rounded-full border border-line bg-surface py-2 pl-10 pr-4 text-sm text-ink shadow-sm outline-none transition placeholder:text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20 [&::-webkit-search-cancel-button]:cursor-pointer"
      />
    </form>
  );
}

const mobileLinkClass =
  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium text-ink transition hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';

function MobileLink({ to, icon: Icon, label, onSelect }) {
  return (
    <Link to={to} onClick={onSelect} className={mobileLinkClass}>
      <Icon aria-hidden="true" className="h-[18px] w-[18px] text-muted" />
      {label}
    </Link>
  );
}

export default function Navbar() {
  const { user, initializing, logout } = useUser();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const urlSearch = location.pathname === '/' ? new URLSearchParams(location.search).get('search') || '' : '';

  const closeMobile = () => setMobileOpen(false);

  const goToSearch = (query) => {
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(query ? `/?search=${encodeURIComponent(query)}` : '/');
  };

  const handleMobileLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      closeMobile();
      toast.info('You have been logged out.');
      navigate('/');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper">
      <div className="container-site flex h-16 items-center justify-between gap-3 lg:h-[72px]">
        <div className="flex items-center gap-7">
          <Link
            to="/"
            onClick={closeMobile}
            aria-label="Inkora — home"
            className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent text-white">
              <FiFeather aria-hidden="true" className="h-[18px] w-[18px]" />
            </span>
            <span className="font-display text-[26px] font-bold leading-none tracking-[-0.02em] text-ink">
              Inkora<span className="text-accent">.</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            <NavLink
              to="/"
              end
              onClick={closeMobile}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isActive ? 'bg-sand text-ink' : 'text-ink/70 hover:bg-sand hover:text-ink'
                }`
              }
            >
              Home
            </NavLink>
          </nav>
        </div>

        <div className="hidden flex-1 justify-center md:flex">
          <div className="w-full max-w-xs lg:max-w-sm">
            <NavbarSearch key={urlSearch} initialValue={urlSearch} onSearch={goToSearch} inputId="navbar-search-desktop" />
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((value) => !value)}
            aria-label={searchOpen ? 'Close search' : 'Search stories'}
            aria-expanded={searchOpen}
            aria-controls="mobile-search"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink transition hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
          >
            {searchOpen ? <FiX aria-hidden="true" className="h-5 w-5" /> : <FiSearch aria-hidden="true" className="h-5 w-5" />}
          </button>

          <Link to="/create-post" className="btn btn-primary btn-sm hidden sm:inline-flex">
            <FiEdit3 aria-hidden="true" className="h-4 w-4" />
            Write
          </Link>

          {initializing ? (
            <span className="h-9 w-9 animate-pulse rounded-full bg-line" aria-hidden="true" />
          ) : user ? (
            <>
              <div className="hidden md:block">
                <Menu />
              </div>
              <Link
                to="/create-post"
                aria-label="Write a story"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:hidden"
              >
                <FiEdit3 aria-hidden="true" className="h-[18px] w-[18px]" />
              </Link>
            </>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                to="/login"
                state={{ from: location }}
                className="btn btn-ghost btn-sm"
              >
                Log in
              </Link>
              <Link to="/register" state={{ from: location }} className="btn btn-primary btn-sm">
                Get started
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink transition hover:bg-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
          >
            {mobileOpen ? <FiX aria-hidden="true" className="h-5 w-5" /> : <FiMenu aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div id="mobile-search" className="border-t border-line bg-surface px-5 py-3 md:hidden">
          <NavbarSearch
            key={urlSearch}
            initialValue={urlSearch}
            onSearch={goToSearch}
            autoFocus
            inputId="navbar-search-mobile"
          />
        </div>
      )}

      {mobileOpen && (
        <div id="mobile-menu" className="border-t border-line bg-surface md:hidden">
          <div className="container-site max-h-[calc(100vh-4rem)] overflow-y-auto py-4">
            <nav aria-label="Mobile" className="flex flex-col gap-0.5">
              <MobileLink to="/" icon={FiHome} label="Home" onSelect={closeMobile} />
              <MobileLink to="/create-post" icon={FiEdit3} label="Write a story" onSelect={closeMobile} />
              {user && (
                <>
                  <MobileLink to="/my-blogs" icon={FiFileText} label="My Blogs" onSelect={closeMobile} />
                  <MobileLink to={`/profile/${user._id}`} icon={FiUser} label="Profile" onSelect={closeMobile} />
                </>
              )}
            </nav>

            <div className="mt-4 border-t border-line pt-4">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 px-1">
                    <Avatar src={user.profilePicture} name={user.username} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{user.username}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleMobileLogout}
                    disabled={loggingOut}
                    className="btn btn-secondary w-full"
                  >
                    <FiLogOut aria-hidden="true" className="h-4 w-4" />
                    {loggingOut ? 'Logging out…' : 'Log out'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link to="/login" state={{ from: location }} onClick={closeMobile} className="btn btn-secondary">
                    Log in
                  </Link>
                  <Link to="/register" state={{ from: location }} onClick={closeMobile} className="btn btn-primary">
                    Get started
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
