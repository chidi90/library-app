import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/*
  AuthLoadingScreen: a calm full-page loader shown while AuthContext checks
  the saved token. It exported so AdminRoute can reuse it too.
*/
export function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-parchment px-6 text-center">
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-royal text-gold shadow-lift">
        <ShieldCheck className="h-7 w-7" aria-hidden="true" />
        {/* A soft pulsing ring behind the icon = "checking, please wait". */}
        <motion.span
          className="absolute inset-0 rounded-2xl border-2 border-gold/60"
          animate={{ scale: [1, 1.35, 1], opacity: [0.7, 0, 0.7] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden="true"
        />
      </div>
      <div>
        <p className="font-display text-xl font-semibold text-royal-deep">
          Checking your library card…
        </p>
        <p className="mt-1 text-sm text-muted">One moment while we open the doors.</p>
      </div>
    </div>
  );
}

/*
  ProtectedRoute: a gate that only lets LOGGED-IN users pass.

  How it works:
  1. While AuthContext is still loading (checking a saved token), we show the
     loader. We must wait; otherwise we might send a logged-in user to login
     for a split second on every refresh.
  2. If nobody is logged in, <Navigate> sends the visitor to /login.
     We also remember where they wanted to go (state.from), so after login
     we can return them there.
  3. Otherwise <Outlet /> draws the child page.

  Used in App.jsx as a layout route:
      <Route element={<ProtectedRoute />}>
        <Route path="loans" element={<MyLoansPage />} />
      </Route>
*/
export default function ProtectedRoute() {
  const { loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
