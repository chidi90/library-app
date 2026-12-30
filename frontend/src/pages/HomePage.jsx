import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  EASE_OUT,
  HoverCard,
  RevealOnScroll,
  StaggerGroup,
  StaggerItem,
} from '../components/MotionPrimitives';
import ResourceCard from '../components/ResourceCard';
import ResourceCardSkeleton from '../components/ResourceCardSkeleton';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../services/api';

/*
  HomePage.jsx — the animated "Wood Library" landing page.

  Sections, top to bottom:
    1. Hero              full-bleed photo with scroll parallax + dark scrim
    2. IntroCard         white card overlapping the hero, 3-colour top bar
    3. NewsAndSlots      Library News (left) + patterned Time Slot cards (right)
    4. Programs          the 2x2 "Our Programs" grid
    5. GoldBanner        Mustard Gold "Stay in the Loop" call to action
    (FeaturedBooks sits between NewsAndSlots and Programs and shows real
    published books from GET /api/resources.)

  Sections 1 and 3–5 use static marketing copy. The Featured Books section
  shows REAL published books from the backend (GET /api/resources).
*/

/* ============================================================
   1. HERO
   The photo moves slower than the page (parallax) and zooms slightly
   as the visitor scrolls. The text drifts down a little and fades,
   so the overlap card below feels like it is sliding over the image.
   ============================================================ */

// Hero text animation: children rise and fade one after another.
const heroContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } },
};

const heroItem = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE_OUT } },
};

function Hero() {
  const sectionRef = useRef(null);

  // scrollYProgress goes from 0 (hero top at screen top) to 1 (hero scrolled away).
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  // Map that progress to real motion values:
  //   imageY          : photo slides down by up to 16% (slower than the scroll)
  //   imageScale      : photo gently zooms from 1.08 to 1.02->1.2
  //   contentY        : text drifts down up to 70px
  //   contentOpacity  : text fades out as the hero leaves the screen
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.08, 1.2]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  return (
    <section
      ref={sectionRef}
      className="relative isolate flex min-h-[82vh] items-center overflow-hidden bg-royal-deep"
    >
      {/* Background photo. -z-20 keeps it behind everything else. */}
      <motion.img
        src="/images/hero-reading-room.jpg"
        alt="The sunlit reading room at The City Library"
        className="absolute inset-0 -z-20 h-full w-full object-cover will-change-transform"
        style={{ y: imageY, scale: imageScale }}
      />

      {/* Dark gradient scrim: keeps the white headline easy to read.
          .hero-scrim reads its colours from the theme variables, so it is
          purple-tinted in Wood and near-black emerald in Emerald. */}
      <div className="hero-scrim absolute inset-0 -z-10" aria-hidden="true" />
      {/* A little extra darkness on the left where the text sits. */}
      <div className="hero-scrim-side absolute inset-0 -z-10" aria-hidden="true" />

      {/* Extra bottom padding leaves room for the overlapping Intro Card. */}
      <motion.div
        className="container-page w-full pt-16 pb-36 sm:pt-20 sm:pb-44"
        style={{ y: contentY, opacity: contentOpacity }}
      >
        <motion.div
          className="max-w-3xl"
          variants={heroContainer}
          initial="hidden"
          animate="show"
        >
          <motion.p variants={heroItem} className="eyebrow text-gold">
            <span className="h-px w-8 bg-gold" aria-hidden="true" />
            Est. 1892 · The City Library
            <span className="h-px w-8 bg-gold" aria-hidden="true" />
          </motion.p>

          <motion.h1
            variants={heroItem}
            className="mt-5 font-display text-[2.6rem] leading-[1.06] font-semibold tracking-tight text-white sm:text-6xl xl:text-7xl"
          >
            Where <em className="italic text-gold">tradition, technology</em> and{' '}
            <em className="italic text-gold">community</em> meet
          </motion.h1>

          <motion.p
            variants={heroItem}
            className="mt-6 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg"
          >
            Books, ideas and quiet corners for every neighbour. Search the shelves from home,
            borrow with your digital card, and reserve a seat for your next visit.
          </motion.p>

          <motion.div variants={heroItem} className="mt-8 flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-white/90 backdrop-blur-md">
              <Clock className="h-4 w-4 text-gold" aria-hidden="true" />
              Open today · 9:00–18:00
            </span>
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-gold">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Free for every member of the city
            </span>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Scroll cue: a small line that gently bounces. Hidden from screen readers. */}
      <motion.span
        className="absolute bottom-8 left-1/2 hidden h-12 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-gold to-gold md:block"
        animate={{ y: [0, 8, 0], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />
    </section>
  );
}

/* ============================================================
   2. INTRO CARD
   A white card that overlaps the bottom edge of the hero (-mt-24).
   z-20 makes it sit above the hero photo. The 3-colour bar at the top
   (Royal Purple | Mustard Gold | Forest Green) is the site's signature.
   ============================================================ */
function IntroCard() {
  return (
    <div id="about" className="container-page relative z-20 -mt-24 sm:-mt-28">
      <RevealOnScroll className="mx-auto max-w-3xl" y={34}>
        <div className="relative overflow-hidden rounded-2xl border border-royal/15 bg-card px-6 py-10 text-center shadow-lift sm:px-12 sm:py-12">
          {/* Signature 3-colour accent bar. */}
          <div className="absolute inset-x-0 top-0 flex h-1.5" aria-hidden="true">
            <span className="h-full flex-1 bg-royal" />
            <span className="h-full flex-1 bg-gold" />
            <span className="h-full flex-1 bg-forest" />
          </div>

          <span className="eyebrow text-gold-hover">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            A little about us
          </span>

          <h2 className="mt-4 font-display text-3xl font-bold text-ink sm:text-4xl">
            A warm, welcoming place for every{' '}
            <em className="italic text-royal">reader</em>
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
            We are a community library where everyone is welcome. Borrow up to three books at a
            time, book a quiet seat in the reading room, and join programs made for children,
            students, adults and neighbours of every age. Tradition lives on our shelves; new
            technology helps you reach it in seconds.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/resources" className="btn btn-primary">
              Explore Catalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/book-visit" className="btn btn-outline">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Book a Visit
            </Link>
          </div>
        </div>
      </RevealOnScroll>
    </div>
  );
}

/* ============================================================
   3. LIBRARY NEWS + DAILY TIME SLOTS
   Left column: two editorial news cards.
   Right column: the signature patterned colour-strip cards. Each card
   has a geometric SVG-patterned strip on the left (alternating purple,
   gold, forest) and a solid purple time-slot badge on the right.
   ============================================================ */

const NEWS = [
  {
    image: '/images/banner-shelves.jpg',
    alt: 'Visitors browsing tall bookshelves in warm light',
    category: 'Reading Room',
    title: 'A new chapter for the Reading Room',
    excerpt:
      'Longer evening hours, softer lighting and 1,200 new titles on the shelves. Come and see what a small renovation can do for a quiet afternoon.',
    date: 'March 18, 2026',
    readTime: '3 min read',
  },
  {
    image: '/images/program-children.jpg',
    alt: 'A librarian reading a picture book to children',
    category: 'Children',
    title: 'The Summer Reading Challenge is back',
    excerpt:
      'Children aged 4 to 12 can read, log their books and earn gold stickers all summer long. Ask at the front desk for a reading passport.',
    date: 'March 9, 2026',
    readTime: '2 min read',
  },
];

// The four daily visit slots. `pattern` picks the strip colour from index.css.
const TIME_SLOTS = [
  {
    time: '09:00–11:00',
    title: 'Morning Study',
    text: 'Quiet desks and warm light for readers, students and early risers.',
    pattern: 'pattern-purple',
  },
  {
    time: '11:00–13:00',
    title: 'Community Corner',
    text: 'Meet neighbours, swap recommendations and browse new arrivals.',
    pattern: 'pattern-gold',
  },
  {
    time: '14:00–16:00',
    title: 'Afternoon Research',
    text: 'Librarians and archivists on hand for projects and family history.',
    pattern: 'pattern-forest',
  },
  {
    time: '16:00–18:00',
    title: 'Evening Reading',
    text: 'Wind down with a good book after work or classes before we close.',
    pattern: 'pattern-purple',
  },
];

function NewsAndSlots() {
  return (
    <section id="news" className="container-page py-20 sm:py-24">
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-12">
        {/* ---------- LEFT column: Library News ---------- */}
        <div className="lg:col-span-7">
          <RevealOnScroll>
            <span className="eyebrow text-royal">
              <span className="h-px w-6 bg-gold" aria-hidden="true" />
              Library News
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              Fresh from the <em className="italic text-royal">shelves</em>
            </h2>
          </RevealOnScroll>

          <StaggerGroup className="mt-8 space-y-8" stagger={0.14}>
            {NEWS.map((story) => (
              <StaggerItem key={story.title}>
                <HoverCard className="group overflow-hidden rounded-2xl border border-royal/15 bg-card shadow-soft transition-shadow duration-300 hover:shadow-lift">
                  {/* Photo with a gentle zoom on hover. */}
                  <div className="relative h-56 overflow-hidden sm:h-72">
                    <img
                      src={story.image}
                      alt={story.alt}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <span className="absolute top-4 left-4 rounded-full bg-card/90 px-3 py-1 text-[11px] font-bold tracking-wide text-royal uppercase backdrop-blur-sm">
                      {story.category}
                    </span>
                  </div>

                  <div className="p-6 sm:p-7">
                    <h3 className="font-display text-2xl font-bold leading-snug text-ink transition-colors duration-300 group-hover:text-royal">
                      {story.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{story.excerpt}</p>
                    <div className="mt-5 flex items-center gap-4 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                        {story.date}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                        {story.readTime}
                      </span>
                    </div>
                  </div>
                </HoverCard>
              </StaggerItem>
            ))}
          </StaggerGroup>

          <RevealOnScroll className="mt-8" delay={0.1}>
            <Link
              to="/resources"
              className="inline-flex items-center gap-2 rounded-lg border border-royal/25 px-5 py-2.5 text-sm font-semibold text-royal transition-all duration-300 hover:-translate-y-0.5 hover:border-royal hover:bg-royal hover:text-on-royal"
            >
              Read all library news
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </RevealOnScroll>
        </div>

        {/* ---------- RIGHT column: Daily Time Slots ---------- */}
        <div id="slots" className="scroll-mt-28 lg:col-span-5">
          <RevealOnScroll>
            <span className="eyebrow text-gold-hover">
              <span className="h-px w-6 bg-gold" aria-hidden="true" />
              Upcoming Visits
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
              Daily <em className="italic text-royal">time slots</em>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Every visit is booked into a two-hour slot. Each slot holds ten readers, so the
              reading room always stays calm.
            </p>
          </RevealOnScroll>

          <StaggerGroup className="mt-8 space-y-4" stagger={0.1}>
            {TIME_SLOTS.map((slot) => (
              <StaggerItem key={slot.time}>
                <HoverCard className="group relative flex overflow-hidden rounded-xl border border-royal/15 bg-card shadow-soft transition-shadow duration-300 hover:shadow-lift">
                  {/* Patterned colour strip on the left. */}
                  <span
                    className={`pattern-strip w-4 shrink-0 sm:w-5 ${slot.pattern}`}
                    aria-hidden="true"
                  />

                  <div className="flex flex-1 items-center justify-between gap-3 p-4 sm:p-5">
                    <div>
                      <h3 className="font-display text-lg font-bold text-ink">{slot.title}</h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted">{slot.text}</p>
                    </div>
                    {/* Solid purple time-slot badge on the right. */}
                    <span className="shrink-0 rounded-lg bg-royal px-3 py-1.5 text-xs font-bold whitespace-nowrap text-on-royal shadow-soft transition-colors duration-300 group-hover:bg-royal-soft">
                      {slot.time}
                    </span>
                  </div>
                </HoverCard>
              </StaggerItem>
            ))}
          </StaggerGroup>

          <RevealOnScroll className="mt-7" delay={0.1}>
            <Link
              to="/book-visit"
              className="inline-flex items-center gap-2 rounded-lg border border-royal/25 px-5 py-2.5 text-sm font-semibold text-royal transition-all duration-300 hover:-translate-y-0.5 hover:border-royal hover:bg-royal hover:text-on-royal"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Check availability
            </Link>
            <p className="mt-3 text-xs text-muted">
              Book up to 30 days ahead. Visits are free for members.
            </p>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   3b. FEATURED BOOKS (real data from GET /api/resources)
   A small preview of the catalog: up to 4 published books. Each card is
   the SAME ResourceCard used on the Catalog page, and links to
   /resources/:id. If the database is empty we show a friendly fallback;
   if the request fails we show the error message with a link to the catalog.
   ============================================================ */

// How many books to preview on the home page.
const FEATURED_LIMIT = 4;

function FeaturedBooks() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /*
    Fetch the catalog once when the section appears.
    WHY AbortController here too: if the visitor clicks a link and leaves
    the home page before the answer arrives, we cancel the request so we
    never update a page that is already gone.
  */
  useEffect(() => {
    const controller = new AbortController();

    const loadFeatured = async () => {
      try {
        const response = await api.get('/resources', { signal: controller.signal });
        const list = Array.isArray(response.data?.data) ? response.data.data : [];
        // The backend returns newest first; we only need the first four.
        setBooks(list.slice(0, FEATURED_LIMIT));
        setLoading(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err, 'Could not load featured books.'));
        setLoading(false);
      }
    };

    loadFeatured();
    return () => controller.abort();
  }, []);

  return (
    <section id="featured" className="container-page pt-2 pb-20 sm:pb-24">
      {/* Heading row: title on the left, "View full catalog" link on the right. */}
      <RevealOnScroll className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-royal">
            <span className="h-px w-6 bg-gold" aria-hidden="true" />
            New on the Shelves
          </span>
          <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
            Featured <em className="italic text-royal">Books</em>
          </h2>
        </div>
        <Link
          to="/resources"
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-royal/25 px-5 py-2.5 text-sm font-semibold text-royal transition-all duration-300 hover:-translate-y-0.5 hover:border-royal hover:bg-royal hover:text-on-royal"
        >
          View full catalog
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </RevealOnScroll>

      <div className="mt-8">
        {/* Loading: same 4-column grid with pulsing skeleton cards. */}
        {loading && (
          <div
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
            role="status"
            aria-label="Loading featured books"
          >
            {Array.from({ length: FEATURED_LIMIT }).map((_, index) => (
              <ResourceCardSkeleton key={index} />
            ))}
          </div>
        )}

        {/* Error: a clean note and a way forward to the catalog. */}
        {!loading && error && (
          <div className="rounded-2xl border border-royal/15 bg-card p-8 text-center shadow-soft">
            <p className="alert-error mx-auto max-w-md rounded-xl px-4 py-3 text-sm">{error}</p>
            <Link to="/resources" className="btn btn-primary mt-5">
              Open the Catalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}

        {/* Empty database: friendly fallback instead of a blank gap. */}
        {!loading && !error && books.length === 0 && (
          <div className="rounded-2xl border border-royal/15 bg-card p-8 text-center shadow-soft">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-tint text-royal">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-2xl font-bold text-ink">
              New books are on their way
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Our librarians are still stocking these shelves. Check the full catalog again soon
              for new arrivals.
            </p>
            <Link to="/resources" className="btn btn-outline mt-5">
              Visit the Catalog
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}

        {/* Success: staggered grid of real books. */}
        {!loading && !error && books.length > 0 && (
          <StaggerGroup className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" stagger={0.08}>
            {books.map((book) => (
              <StaggerItem key={book._id} className="h-full">
                <ResourceCard resource={book} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        )}
      </div>
    </section>
  );
}

/* ============================================================
   4. PROGRAMS (2 x 2 grid)
   Horizontal cards: a crisp thumbnail photo on the left, title and short
   description on the right. They stagger in as the grid scrolls into view.
   ============================================================ */
const PROGRAMS = [
  {
    title: 'Adult Programs',
    description:
      'Workshops, author talks, book clubs and writing circles for grown-up readers.',
    image: '/images/program-adults.jpg',
    alt: 'Adults taking part in a workshop around a table',
  },
  {
    title: 'Children & Families',
    description:
      'Story time, reading challenges and play-based learning for our youngest readers.',
    image: '/images/program-children.jpg',
    alt: 'Children listening to a story in the library corner',
  },
  {
    title: 'Teens & Students',
    description:
      'Study nights, exam support and creative labs for secondary school students.',
    image: '/images/program-teens.jpg',
    alt: 'Teenagers studying together with laptops',
  },
  {
    title: 'Local History Archive',
    description:
      'City records, old photographs and genealogy help, preserved for everyone.',
    image: '/images/program-archive.jpg',
    alt: 'Hands archiving old photographs in the local history room',
  },
];

function Programs() {
  return (
    <section id="programs" className="scroll-mt-24 border-y border-royal/15 bg-card py-20 sm:py-24">
      <div className="container-page">
        <RevealOnScroll className="text-center">
          <span className="eyebrow text-royal">
            <span className="h-px w-6 bg-gold" aria-hidden="true" />
            Our Programs
            <span className="h-px w-6 bg-gold" aria-hidden="true" />
          </span>
          <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
            Something for <em className="italic text-royal">everyone</em>
          </h2>
        </RevealOnScroll>

        <StaggerGroup className="mt-10 grid gap-6 sm:grid-cols-2" stagger={0.1}>
          {PROGRAMS.map((program) => (
            <StaggerItem key={program.title}>
              <HoverCard className="group flex h-full overflow-hidden rounded-2xl border border-royal/15 bg-parchment/60 shadow-soft transition-shadow duration-300 hover:border-gold/40 hover:shadow-lift">
                {/* Thumbnail photo on the left. */}
                <div className="relative w-28 shrink-0 overflow-hidden sm:w-36 md:w-40">
                  <img
                    src={program.image}
                    alt={program.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                  {/* Soft purple tint that fades away on hover. */}
                  <span
                    className="absolute inset-0 bg-royal/10 transition-opacity duration-500 group-hover:opacity-0"
                    aria-hidden="true"
                  />
                </div>

                {/* Text on the right. */}
                <div className="flex flex-1 flex-col justify-center p-4 sm:p-5">
                  <h3 className="font-display text-lg font-bold text-ink transition-colors duration-300 group-hover:text-royal sm:text-xl">
                    {program.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted sm:text-sm">
                    {program.description}
                  </p>
                </div>
              </HoverCard>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}

/* ============================================================
   5. GOLD CALLOUT BANNER
   Full-width Mustard Gold band over a tinted photo. The buttons change
   depending on whether the visitor already has an account.
   ============================================================ */
function GoldBanner() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="relative isolate overflow-hidden bg-gold">
      {/* Photo under a gold wash. -z-20 and -z-10 keep the layers ordered. */}
      <img
        src="/images/banner-shelves.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-gold via-gold/90 to-gold-hover/85"
        aria-hidden="true"
      />

      <div className="container-page py-20 text-center sm:py-24">
        <RevealOnScroll>
          <span className="eyebrow text-royal-deep">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Stay in the Loop
          </span>
          <h2 className="mt-4 font-display text-4xl font-bold text-royal-deep sm:text-5xl">
            Start borrowing <em className="italic">today</em>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-royal-deep/85">
            Your library card opens every shelf, every visit slot and every program. Create an
            account in under a minute, or sign in if you already have one.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            {isAuthenticated ? (
              <>
                <Link
                  to="/resources"
                  className="btn bg-royal-deep text-white shadow-soft hover:-translate-y-0.5 hover:bg-royal hover:text-on-royal hover:shadow-lift"
                >
                  Explore the Catalog
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/book-visit" className="btn btn-outline-dark">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  Book a Visit
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/signup"
                  className="btn bg-royal-deep text-white shadow-soft hover:-translate-y-0.5 hover:bg-royal hover:text-on-royal hover:shadow-lift"
                >
                  Create a free account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/login" className="btn btn-outline-dark">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}

/* The page itself: simply stacks the sections in order. */
export default function HomePage() {
  return (
    <>
      <Hero />
      <IntroCard />
      <NewsAndSlots />
      <FeaturedBooks />
      <Programs />
      <GoldBanner />
    </>
  );
}
