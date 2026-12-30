import { useEffect } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { PageTransition } from '../components/MotionPrimitives';

/*
  MainLayout.jsx — the frame around every normal page.

  Structure:
      <Navbar />            (two-tier header)
      <main>
        <PageTransition />  (the current page, animated in and out)
      </main>
      <Footer />

  How the animated page change works:
  - useOutlet() gives us the element for the current route (Home, Catalog ...).
  - AnimatePresence watches its children. When the route changes, the `key`
    (the URL path) changes, so AnimatePresence keeps the OLD page for a moment
    to play its exit animation, then mounts the NEW page and plays its entrance.
  - mode="wait" means: finish the exit first, then start the entrance. Pages
    never overlap, which keeps the motion calm and readable.
*/
export default function MainLayout() {
  const location = useLocation();
  const outlet = useOutlet();

  // Every new page starts at the top of the window (like a real page load).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-parchment">
      <Navbar />

      <main className="flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <PageTransition key={location.pathname}>{outlet}</PageTransition>
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
