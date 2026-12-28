import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Restores scroll to the top of the page whenever the route or query changes. */
export default function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, search]);

  return null;
}
