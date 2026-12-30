import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  Clock,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from './ThemeToggle';

/*
  Navbar.jsx — the two-tier header, shared by both themes.

  Tier 1 (top utility bar): slim Royal Purple strip with the library hours
  and quick links (Book a Visit, My Loans, Login / Account).
  Tier 2 (main bar): white bar with the logo, page links, and the bordered
  "Search Catalog" button. It sticks to the top of the screen and, once the
  page scrolls, gains a frosted-glass blur and a soft shadow.

  On small screens the main links move into a slide-in drawer.
*/

// The main links, defined once so desktop and mobile lists stay in sync.
const MAIN_LINKS = [
  { label: 'Home', to: '/', end: true },
  { label: 'Catalog', to: '/resources' },
  { label: 'Book a Visit', to: '/book-visit' },
  { label: 'My Loans', to: '/loans' },
];

// Class names for a desktop link. The active page gets purple + an underline.
const desktopLinkClass = ({ isActive }) =>
  [
    'relative rounded-md px-3 py-2 text-sm font-medium transition-colors duration-200',
    isActive ? 'text-royal' : 'text-ink/70 hover:text-royal',
    isActive
      ? 'after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold'
      : '',
  ].join(' ');

/*
  Logo: the official City Library logo from /public/logo.png.
  The image is 1536 x 1024 (a 3:2 shape). We only set the HEIGHT with
  Tailwind (h-11 on phones, h-12 on larger screens) and add w-auto, so the
  browser keeps the exact 3:2 shape and the logo never looks stretched.
  The width and height attributes below tell the browser the real image size
  before it loads. That stops the header from jumping when the image appears.
  The whole logo is wrapped in a <Link>, so clicking it goes back to "/".

  In the Obsidian Emerald theme the header bar is dark, but the logo has
  dark navy lettering. So in Emerald only, we put the logo inside a clean
  white rounded badge. That keeps the lettering razor-sharp. In Wood the
  header is already white, so no badge is needed.
*/
function Logo() {
  const { isEmerald } = useTheme();

  return (
    <Link
      to="/"
      className={[
        'group inline-flex shrink-0 items-center transition-all duration-300',
        isEmerald ? 'rounded-xl bg-white px-2.5 py-1.5 shadow-soft' : '',
      ].join(' ')}
      aria-label="The City Library — home"
    >
      <img
        src="/logo.png"
        alt="The City Library"
        width="1536"
        height="1024"
        className="h-9 w-auto transition-transform duration-300 group-hover:scale-[1.03] sm:h-10"
      />
    </Link>
  );
}

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  /*
    Glass effect on scroll: listen to the window scroll and switch a flag
    when the user has moved more than 12px down. The listener is passive
    (it never blocks scrolling) and is removed when Navbar unmounts.
  */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll(); // Set the right value on first load (for example after refresh).
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  /*
    While the drawer is open, stop the page behind it from scrolling.
    The cleanup puts scrolling back when the drawer closes or unmounts.
  */
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const firstName = user?.name?.split(' ')[0] || 'Reader';

  // Log out, close the drawer, and go to the home page.
  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    navigate('/');
  };

  return (
    <header>
      {/* ============ TIER 1: slim Royal Purple utility bar ============ */}
      <div className="border-b border-royal/20 bg-royal-deep text-white">
        <div className="container-page flex h-9 items-center justify-between gap-4 text-[12px]">
          {/* Library hours (hidden on very small screens to save space). */}
          <p className="hidden items-center gap-2 text-white/80 sm:flex">
            <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>Mon–Fri 9:00–18:00</span>
            <span className="text-white/30">·</span>
            <span>Sat 10:00–16:00</span>
          </p>
          {/* On mobile, show a short welcome instead. */}
          <p className="flex items-center gap-2 text-white/80 sm:hidden">
            <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>Mon–Fri 9:00–18:00</span>
          </p>

          <nav aria-label="Quick links" className="flex items-center gap-4 sm:gap-5">
            <Link
              to="/book-visit"
              className="hidden items-center gap-1.5 text-white/80 transition-colors hover:text-gold sm:inline-flex"
            >
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Book a Visit
            </Link>
            <Link
              to="/loans"
              className="hidden text-white/80 transition-colors hover:text-gold sm:inline"
            >
              My Loans
            </Link>

            {isAuthenticated ? (
              <span className="flex items-center gap-3">
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 text-white/90 transition-colors hover:text-gold"
                >
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Hi, {firstName}</span>
                  <span className="sm:hidden">Account</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex cursor-pointer items-center gap-1 text-white/70 transition-colors hover:text-gold"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="font-semibold text-gold transition-colors hover:text-white"
                >
                  Login
                </Link>
                <span className="text-white/30">/</span>
                <Link to="/signup" className="text-white/80 transition-colors hover:text-gold">
                  Join
                </Link>
              </span>
            )}
          </nav>
        </div>
      </div>

      {/* ============ TIER 2: sticky white main bar ============ */}
      <div
        className={[
          'sticky top-0 z-40 border-b transition-all duration-300',
          scrolled
            ? 'border-royal/15 bg-card/80 shadow-soft backdrop-blur-md'
            : 'border-transparent bg-card',
        ].join(' ')}
      >
        <div className="container-page flex h-[72px] items-center justify-between gap-4">
          <Logo />

          {/* Desktop navigation links. */}
          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {MAIN_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={desktopLinkClass}>
                {link.label}
              </NavLink>
            ))}
            {isAdmin && (
              <NavLink to="/admin" className={desktopLinkClass}>
                Dashboard
              </NavLink>
            )}
          </nav>

          {/* Right side actions: Search Catalog + small Sign in + mobile menu. */}
          <div className="flex items-center gap-2.5">
            <Link
              to="/resources"
              className="hidden items-center gap-2 rounded-lg border border-gold/70 px-4 py-2 text-sm font-semibold text-royal transition-all duration-300 hover:-translate-y-0.5 hover:border-royal hover:bg-royal hover:text-on-royal sm:inline-flex"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Search Catalog
            </Link>

            {!isAuthenticated && (
              <Link to="/login" className="btn btn-primary hidden px-4 py-2 lg:inline-flex">
                Sign in
              </Link>
            )}

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden items-center gap-1.5 rounded-lg bg-gold-tint px-3 py-2 text-sm font-semibold text-royal lg:inline-flex"
                title="Admin dashboard"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin
              </Link>
            )}

            {/* Theme switch: visible on every screen size (desktop and mobile). */}
            <ThemeToggle />

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-royal/15 text-royal transition-colors hover:bg-royal-tint lg:hidden"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* ============ MOBILE DRAWER ============ */}
      {/* AnimatePresence keeps the drawer in the page while it animates out. */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            {/* Dark backdrop. Clicking it closes the drawer. */}
            <motion.button
              key="drawer-backdrop"
              type="button"
              aria-label="Close menu"
              className="fixed inset-0 z-50 cursor-pointer bg-royal-deep/50 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />

            {/* The sliding white panel. */}
            <motion.aside
              key="drawer-panel"
              className="fixed top-0 right-0 z-50 flex h-full w-[84%] max-w-sm flex-col bg-card p-6 shadow-lift lg:hidden"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Mobile navigation"
            >
              <div className="flex items-center justify-between">
                <Logo />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-royal/15 text-royal transition-colors hover:bg-royal-tint"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Drawer links. Each one closes the drawer and uses the route. */}
              <nav className="mt-8 flex flex-col gap-1" aria-label="Mobile links">
                {MAIN_LINKS.map((link, index) => (
                  <motion.div
                    key={link.to}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.08 + index * 0.05, duration: 0.3 }}
                  >
                    <NavLink
                      to={link.to}
                      end={link.end}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        [
                          'flex items-center justify-between rounded-xl px-4 py-3 font-display text-xl transition-colors',
                          isActive
                            ? 'bg-royal-tint text-royal'
                            : 'text-ink hover:bg-royal-tint hover:text-royal',
                        ].join(' ')
                      }
                    >
                      {link.label}
                      <BookOpen className="h-4 w-4 text-gold" aria-hidden="true" />
                    </NavLink>
                  </motion.div>
                ))}

                {isAdmin && (
                  <NavLink
                    to="/admin"
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      [
                        'flex items-center justify-between rounded-xl px-4 py-3 font-display text-xl transition-colors',
                        isActive
                          ? 'bg-gold-tint text-royal'
                          : 'text-ink hover:bg-gold-tint hover:text-royal',
                      ].join(' ')
                    }
                  >
                    Dashboard
                    <ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />
                  </NavLink>
                )}
              </nav>

              {/* Bottom of the drawer: account actions. */}
              <div className="mt-auto space-y-3 border-t border-royal/10 pt-6">
                <Link
                  to="/resources"
                  onClick={() => setDrawerOpen(false)}
                  className="btn btn-outline w-full"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Search Catalog
                </Link>

                {isAuthenticated ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setDrawerOpen(false)}
                      className="btn btn-primary w-full"
                    >
                      <UserRound className="h-4 w-4" aria-hidden="true" />
                      My Profile
                    </Link>
                    <button type="button" onClick={handleLogout} className="btn btn-outline-dark w-full">
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setDrawerOpen(false)}
                      className="btn btn-primary w-full"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setDrawerOpen(false)}
                      className="btn btn-outline-dark w-full"
                    >
                      Create an account
                    </Link>
                  </>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
