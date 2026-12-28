import { Navigate, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import Loader from './Loader';

/** Only renders children for signed-in users; sends everyone else to /login. */
export default function ProtectedRoute({ children }) {
  const { user, initializing } = useUser();
  const location = useLocation();

  if (initializing) {
    return <Loader label="Checking your session…" />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
