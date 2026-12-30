import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/*
  AuthShell.jsx — the shared split-screen frame for Login and Signup.

  Left side (large screens only): a deep Royal Purple panel with slow-moving
  blurry colour orbs (animated with Framer Motion), an editorial quote, and
  a frosted glass facts card. Right side: the parchment area holding the
  white form card with the 3-colour accent bar.

  Props:
    eyebrow  small label above the heading
    title    the heading (JSX so we can mix italic gold words)
    subtitle short paragraph under the heading
    children the form itself
    footer   a small line with a link to the other auth page
*/

// Three "facts" fans can read while they sign in.
const FACTS = [
  { value: '3', label: 'loans at a time' },
  { value: '14', label: 'days per loan' },
  { value: '10', label: 'seats per visit slot' },
];

// The purple panel's background orbs. Each one drifts at a different speed,
// so the backdrop feels alive but never distracts from the form.
function AmbientOrbs() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Soft geometric pattern over the whole panel. */}
      <div className="pattern-purple absolute inset-0 opacity-20" />

      <motion.div
        className="absolute -top-24 -left-20 h-96 w-96 rounded-full bg-royal-soft/50 blur-3xl"
        animate={{ x: [0, 42, 0], y: [0, 30, 0], scale: [1, 1.14, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -right-24 -bottom-24 h-[28rem] w-[28rem] rounded-full bg-gold/25 blur-3xl"
        animate={{ x: [0, -34, 0], y: [0, -40, 0], scale: [1, 1.18, 1] }}
        transition={{ duration: 21, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-1/3 right-1/4 h-56 w-56 rounded-full bg-forest/40 blur-3xl"
        animate={{ x: [0, -24, 0], y: [0, 34, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}

export default function AuthShell({ eyebrow, title, subtitle, children, footer }) {
  // We ask the theme context which look is active. The page background comes
  // from the body (transparent here) so the emerald glow can show through in
  // Emerald mode. Only the mobile logo needs a conditional white badge.
  const { isEmerald } = useTheme();

  return (
    <div className="flex min-h-screen">
      {/* ============ LEFT: deep purple editorial panel ============ */}
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-royal-deep p-12 text-white lg:flex xl:p-16">
        <AmbientOrbs />

        {/*
          Everything below sits above the orbs (relative z-10).
          Top of the purple panel: the official logo in a white rounded badge.
          The badge gives the dark navy logo text a bright, readable background.
          The image keeps its 3:2 shape because we fix only the height (h-14)
          and let the width follow automatically (w-auto).
        */}
        <div className="relative z-10">
          <Link
            to="/"
            className="inline-flex items-center rounded-2xl bg-white px-4 py-2.5 shadow-lift transition-transform duration-300 hover:-translate-y-0.5"
            aria-label="The City Library — home"
          >
            <img
              src="/logo.png"
              alt="The City Library"
              width="1536"
              height="1024"
              className="h-14 w-auto"
            />
          </Link>
        </div>

        <motion.div
          className="relative z-10 max-w-lg"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        >
          <span className="eyebrow text-gold">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Your library card, online
          </span>
          <p className="mt-5 font-display text-4xl leading-tight font-semibold xl:text-5xl">
            Where <em className="text-gold">tradition</em>,{' '}
            <em className="text-gold">technology</em> and{' '}
            <em className="text-gold">community</em> meet.
          </p>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/70">
            Search the shelves, borrow a book, or reserve a quiet seat for your next study visit —
            all from one account.
          </p>
        </motion.div>

        <motion.div
          className="glass-card relative z-10 grid grid-cols-3 gap-4 rounded-2xl p-5"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
        >
          {FACTS.map((fact) => (
            <div key={fact.label}>
              <p className="font-display text-3xl font-bold text-gold">{fact.value}</p>
              <p className="mt-1 text-xs leading-snug text-white/70">{fact.label}</p>
            </div>
          ))}
        </motion.div>
      </aside>

      {/* ============ RIGHT: form area ============ */}
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-5 py-12 sm:px-10">
        {/* A soft gold glow in the top-right corner for warmth. */}
        <div
          className="pointer-events-none absolute -top-28 -right-28 h-80 w-80 rounded-full bg-gold/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-royal/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative w-full max-w-md">
          {/*
            Top of the form on small screens, where the purple panel is hidden.
            In Wood mode the page is light parchment, so the logo sits directly
            on it. In Emerald mode the page is dark, so we add the same white
            rounded badge used on dark surfaces elsewhere. Still a link to "/".
          */}
          <Link
            to="/"
            className={[
              'mb-6 inline-flex items-center transition-all duration-300 lg:hidden',
              isEmerald ? 'rounded-xl bg-white px-3 py-2 shadow-soft' : '',
            ].join(' ')}
            aria-label="The City Library — home"
          >
            <img
              src="/logo.png"
              alt="The City Library"
              width="1536"
              height="1024"
              className="h-12 w-auto"
            />
          </Link>

          <motion.div
            className="relative overflow-hidden rounded-3xl border border-royal/15 bg-card p-7 shadow-lift sm:p-10"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Signature 3-colour top bar. */}
            <div className="absolute inset-x-0 top-0 flex h-1.5" aria-hidden="true">
              <span className="h-full flex-1 bg-royal" />
              <span className="h-full flex-1 bg-gold" />
              <span className="h-full flex-1 bg-forest" />
            </div>

            <span className="eyebrow text-gold-hover">{eyebrow}</span>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">{subtitle}</p>

            <div className="mt-7">{children}</div>

            {footer && (
              <div className="mt-7 border-t border-royal/10 pt-6 text-center text-sm text-muted">
                {footer}
              </div>
            )}
          </motion.div>

          <p className="mt-6 text-center text-xs text-muted">
            <Link to="/" className="transition-colors hover:text-royal">
              ← Back to The City Library home
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
