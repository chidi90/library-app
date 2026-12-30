import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CircleCheck, CircleX, PenLine } from 'lucide-react';
import { HoverCard } from './MotionPrimitives';

/*
  ResourceCard.jsx — one book in a grid (Catalog page and Home page).

  Think of this card as a small shelf label:
    - the book cover (or a theme-aware placeholder cover),
    - the category pill,
    - the LIVE availability badge ("3 of 4 available" or "Out of Stock"),
    - a short description snippet.

  The WHOLE card is a <Link> to /resources/:id, so a click anywhere opens
  the book's detail page. No separate "open" button is needed.

  Every colour comes from our semantic Tailwind classes (bg-card, text-ink,
  text-muted, bg-royal, pill-accent, pill-success, pill-danger ...). Those
  classes read the theme variables in index.css, so this ONE component
  looks like a white purple-accent card in Wood and a dark emerald glass
  card in Emerald. No theme checks and no duplicate cards.
*/

/*
  BookCover: shows the book's cover image when a URL exists and loads.
  If the URL is missing or the image breaks, we fall back to a clean
  decorative cover (.book-cover) with a BookOpen icon.
  WHY: a broken image icon would look unfinished, and most catalog books
  do not have a cover URL yet.
*/
export function BookCover({ resource, className = '', iconClassName = 'h-14 w-14' }) {
  // Remember if the browser could not load the cover image.
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(resource.coverImageUrl) && !imageFailed;

  return (
    <div className={`book-cover relative overflow-hidden ${className}`}>
      {showImage ? (
        <img
          src={resource.coverImageUrl}
          alt={`Cover of ${resource.title}`}
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
          <BookOpen className={`${iconClassName} text-white/80`} />
        </div>
      )}
    </div>
  );
}

export default function ResourceCard({ resource }) {
  // A book is available when at least one copy is on the shelf.
  const isAvailable = resource.availableCopies > 0;
  const availableText = `${resource.availableCopies} of ${resource.totalCopies} available`;

  return (
    /*
      HoverCard lifts the card 4px with a spring. The border and shadow
      classes below add the emerald glow in Emerald mode, because
      shadow-lift itself is an emerald glow in that theme.
    */
    <HoverCard className="group h-full overflow-hidden rounded-2xl border border-royal/15 bg-card shadow-soft transition-[border-color,box-shadow] duration-300 hover:border-royal/50 hover:shadow-lift">
      <Link to={`/resources/${resource._id}`} className="flex h-full flex-col focus:outline-none">
        {/* Cover area with the category pill on top. */}
        <div className="relative">
          <BookCover
            resource={resource}
            className="h-40 w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
          {/* Gold spine line on the left edge for a classic library feel. */}
          <span className="absolute top-0 left-0 h-full w-1.5 bg-gold" aria-hidden="true" />
        </div>

        {/* Text area. */}
        <div className="flex flex-1 flex-col p-5">
          {/* Top row: category pill on the left, live availability on the right. */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="pill pill-accent">{resource.category}</span>
            {isAvailable ? (
              <span className="pill pill-success">
                <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {availableText}
              </span>
            ) : (
              <span className="pill pill-danger">
                <CircleX className="h-3.5 w-3.5" aria-hidden="true" />
                Out of Stock
              </span>
            )}
          </div>

          {/* Title: two lines maximum so every card stays the same height. */}
          <h3 className="mt-4 line-clamp-2 font-display text-xl leading-snug font-bold text-ink transition-colors duration-300 group-hover:text-royal">
            {resource.title}
          </h3>

          {/* Author. */}
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-muted">
            <PenLine className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
            {resource.author}
          </p>

          {/* Concise description snippet: two lines maximum. */}
          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">
            {resource.description}
          </p>

          {/* Footer link hint that slides its arrow on hover. */}
          <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-semibold text-royal">
            View details
            <ArrowRight
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
        </div>
      </Link>
    </HoverCard>
  );
}
