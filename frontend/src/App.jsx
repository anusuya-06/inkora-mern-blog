import { Navigate, Route, Routes } from 'react-router-dom';
import { useUser } from './context/UserContext';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import CreatePost from './pages/CreatePost';
import EditPost from './pages/EditPost';
import Home from './pages/Home';
import Login from './pages/Login';
import LogOut from './pages/LogOut';
import MyBlogs from './pages/MyBlogs';
import NotFound from './pages/NotFound';
import PostDetails from './pages/PostDetails';
import Profile from './pages/Profile';
import Register from './pages/Register';

/** /profile has no id of its own — send signed-in users to their profile page. */
function ProfileRedirect() {
  const { user } = useUser();
  return <Navigate to={`/profile/${user._id}`} replace />;
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <ScrollToTop />
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/posts/:id" element={<PostDetails />} />
          <Route path="/profile/:id" element={<Profile />} />
          <Route path="/logout" element={<LogOut />} />
          <Route
            path="/create-post"
            element={
              <ProtectedRoute>
                <CreatePost />
              </ProtectedRoute>
            }
          />
          <Route
            path="/edit-post/:id"
            element={
              <ProtectedRoute>
                <EditPost />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-blogs"
            element={
              <ProtectedRoute>
                <MyBlogs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfileRedirect />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
