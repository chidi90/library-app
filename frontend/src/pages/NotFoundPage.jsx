import { Link } from 'react-router-dom';
import { BookOpen, Home } from 'lucide-react';
import { RevealOnScroll } from '../components/MotionPrimitives';

/*
  NotFoundPage.jsx — shown for any URL that does not match a route.
  It keeps the visitor inside the library instead of a dead end.
*/
export default function NotFoundPage() {
  return (
    <section className="container-page flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
      <RevealOnScroll>
        <span className="eyebrow text-gold-hover">Error 404</span>

        {/* Big, quiet number behind the message. Hidden from screen readers. */}
        <p
          className="mt-2 font-display text-7xl font-extrabold text-royal/15 select-none sm:text-8xl"
          aria-hidden="true"
        >
          404
        </p>

        <h1 className="font-display text-3xl font-bold text-royal-deep sm:text-4xl">
          This shelf is <em className="italic text-gold-hover">empty</em>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-muted">
          The page you were looking for is not in our catalog. It may have moved, or the link has a
          small typo.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/" className="btn btn-primary">
            <Home className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
          <Link to="/resources" className="btn btn-outline">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Browse the Catalog
          </Link>
        </div>
      </RevealOnScroll>
    </section>
  );
}
