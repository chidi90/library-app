import { Link } from 'react-router-dom';
import { ArrowRight, CircleCheck, Sparkles } from 'lucide-react';
import { RevealOnScroll, StaggerGroup, StaggerItem } from './MotionPrimitives';

/*
  PagePlaceholder.jsx — the clean, styled "coming next" card.

  Module 7 builds the shell of the app. The full pages for Resources, Loans,
  Visits, Profile and Admin arrive in later modules. Until then, each of those
  routes shows this card so every link works and nothing is a blank screen.

  Props:
    eyebrow    small label above the title
    title      the page title (plain text, shown in Playfair Display)
    description short paragraph about what the page will do
    icon       a lucide icon component
    accent     'purple' | 'gold' | 'forest'  (colour of the icon badge)
    planned    list of short feature lines that will live here
    action     { label, to }  optional button
*/

// Colour choices per accent name. Keeping them in one object avoids messy ifs.
const ACCENTS = {
  purple: {
    // text-on-royal is white in Wood and dark green in Emerald, so the
    // icon always has strong contrast on the royal background.
    badge: 'bg-royal text-on-royal',
    chip: 'bg-royal-tint text-royal',
    dot: 'bg-royal',
    button: 'btn-primary',
  },
  gold: {
    badge: 'bg-gold text-royal-deep',
    chip: 'bg-gold-tint text-gold-hover',
    dot: 'bg-gold',
    button: 'btn-primary',
  },
  forest: {
    badge: 'bg-forest text-white',
    chip: 'bg-forest-tint text-forest',
    dot: 'bg-forest',
    button: 'btn-primary',
  },
};

export default function PagePlaceholder({
  eyebrow,
  title,
  description,
  icon: Icon,
  accent = 'purple',
  planned = [],
  action,
}) {
  const colors = ACCENTS[accent] || ACCENTS.purple;

  return (
    <section className="container-page py-14 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <RevealOnScroll>
          <div className="relative overflow-hidden rounded-3xl border border-royal/15 bg-card p-8 shadow-soft sm:p-12">
            {/* The signature 3-colour accent bar: Purple | Gold | Forest. */}
            <div className="absolute inset-x-0 top-0 flex h-1.5" aria-hidden="true">
              <span className="h-full flex-1 bg-royal" />
              <span className="h-full flex-1 bg-gold" />
              <span className="h-full flex-1 bg-forest" />
            </div>

            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              <span
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${colors.badge} shadow-soft`}
              >
                <Icon className="h-8 w-8" aria-hidden="true" />
              </span>

              <div>
                <span className={`eyebrow rounded-full px-3 py-1 ${colors.chip}`}>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {eyebrow}
                </span>
                <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
                  {title}
                </h1>
              </div>
            </div>

            <p className="mt-6 text-[15px] leading-relaxed text-muted">{description}</p>

            {planned.length > 0 && (
              <div className="mt-8">
                <p className="eyebrow text-royal/70">Planned for this page</p>
                <StaggerGroup className="mt-4 grid gap-3 sm:grid-cols-2" stagger={0.07}>
                  {planned.map((line) => (
                    <StaggerItem
                      key={line}
                      className="flex items-start gap-2.5 rounded-xl bg-parchment px-4 py-3 text-sm text-ink"
                    >
                      <CircleCheck
                        className={`mt-0.5 h-4 w-4 shrink-0 ${accent === 'gold' ? 'text-gold' : accent === 'forest' ? 'text-forest' : 'text-royal'}`}
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </StaggerItem>
                  ))}
                </StaggerGroup>
              </div>
            )}

            <div className="mt-10 flex flex-col gap-3 border-t border-royal/10 pt-7 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-muted">
                This screen is a Module 7 placeholder. The full features arrive in the next modules.
              </p>
              {action && (
                <Link to={action.to} className={`btn ${colors.button} shrink-0`}>
                  {action.label}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </RevealOnScroll>
      </div>
    </section>
  );
}
