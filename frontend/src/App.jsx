import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';

import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import AmbientGlowBackground from './components/AmbientGlowBackground';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ResourcesPage from './pages/ResourcesPage';
import ResourceDetailPage from './pages/ResourceDetailPage';
import MyLoansPage from './pages/MyLoansPage';
import BookVisitPage from './pages/BookVisitPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NotFoundPage from './pages/NotFoundPage';

/*
  App.jsx — the map of the whole frontend.

  Four providers wrap everything:
  1. <MotionConfig reducedMotion="user">
     Framer Motion reads the visitor's system setting. If they asked their
     computer for less motion, transform animations are turned off for them.
  2. <ThemeProvider>
     Shares the current UI theme (Wood Library or Obsidian Emerald) with
     every page and the Navbar toggle. It sets data-theme on <html>.
  3. <BrowserRouter>
     Lets React Router read the URL and decide which page to show.
  4. <AuthProvider>
     Shares the logged-in user with every page and guard.
     It sits inside BrowserRouter because some of its behaviour is easier
     to reason about when the router is already present.

  <AmbientGlowBackground /> sits inside ThemeProvider because it needs to
  know the theme. It paints drifting emerald light pools in Emerald mode
  and stays invisible in Wood mode.

  Route groups:
  - Standalone pages (/login, /signup): no navbar or footer, just the
    split-screen auth design.
  - Pages inside <MainLayout>: shared two-tier navbar + animated page swap
    + purple footer.
      * public: Home, Catalog
      * <ProtectedRoute>: any logged-in user (My Loans, Book a Visit, Profile)
      * <AdminRoute>: admins only (Dashboard)
      * * -> NotFoundPage for every unknown URL (no blank screens, no 404s).
*/
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            {/* Soft emerald ambience behind every route (Emerald theme only). */}
            <AmbientGlowBackground />

            <Routes>
            {/* ---------- Auth pages (standalone split-screen) ---------- */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            {/* ---------- Pages with the shared Navbar + Footer ---------- */}
            <Route element={<MainLayout />}>
              <Route index element={<HomePage />} />
              <Route path="resources" element={<ResourcesPage />} />
              <Route path="resources/:id" element={<ResourceDetailPage />} />

              {/* Logged-in members and admins */}
              <Route element={<ProtectedRoute />}>
                <Route path="loans" element={<MyLoansPage />} />
                <Route path="book-visit" element={<BookVisitPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* Admins only */}
              <Route element={<AdminRoute />}>
                <Route path="admin" element={<AdminDashboardPage />} />
              </Route>

              {/* Anything else -> friendly not-found page */}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </MotionConfig>
  );
}
