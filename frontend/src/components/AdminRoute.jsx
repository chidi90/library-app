import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthLoadingScreen } from './ProtectedRoute';

/*
  AdminRoute: a stricter gate. Only ADMIN users may pass.

  It is the front-desk door with "Staff only" on it:
  1. While AuthContext checks the saved token -> show the loader.
  2. Not logged in at all -> go to /login (and remember the target page).
  3. Logged in, but role is "member" -> go to the catalog. Members should
     never see the admin dashboard.
  4. Logged in as admin -> show the child page.

  Remember: this is only the user interface. The backend routes are also
  protected with protect + authorize('admin'), so real safety lives there.
*/
export default function AdminRoute() {
  const { loading, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!isAdmin) {
    return <Navigate to="/resources" replace />;
  }

  return <Outlet />;
}
