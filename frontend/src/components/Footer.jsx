import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Camera,
  Clock,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { RevealOnScroll } from './MotionPrimitives';

/*
  Footer.jsx — the deep Royal Purple closing section.

  Layout:
  - A top row with the wordmark and circular icon links.
  - Three link columns: Resources, Contact, Learn More.
  - A thin bottom bar with copyright.

  Everything sits on a textured purple background (the .footer-texture class
  in index.css adds soft light pools and faint diamonds).
*/

// The three columns, defined as data so the markup stays short and clean.
const FOOTER_COLUMNS = [
  {
    heading: 'Resources',
    items: [
      { label: 'Search the Catalog', to: '/resources' },
      { label: 'Book a Visit', to: '/book-visit' },
      { label: 'My Loans', to: '/loans' },
      { label: 'My Profile', to: '/profile' },
      { label: 'Create an Account', to: '/signup' },
    ],
  },
  {
    heading: 'Contact',
    // Contact lines are plain text (not links), with an icon for each.
    items: [
      { icon: MapPin, text: '12 Reading Room Lane, City Centre' },
      { icon: Phone, text: '+234 800 000 0000' },
      { icon: Mail, text: 'hello@thecitylibrary.org' },
      { icon: Clock, text: 'Mon–Fri 9:00–18:00 · Sat 10:00–16:00' },
    ],
  },
  {
    heading: 'Learn More',
    items: [
      {
        label: 'Our Programs',
        href: '/#programs',
      },
      { label: 'Reading Room News', href: '/#news' },
      { label: 'Borrowing Rules', href: '/#about' },
      { label: 'Visit Slots', href: '/#slots' },
    ],
  },
];

// Circular icon links: a shared style for the social row.
const SOCIALS = [
  { label: 'Website', icon: Globe },
  { label: 'Photos', icon: Camera },
  { label: 'Community chat', icon: MessageCircle },
  { label: 'Newsletter', icon: Send },
];

// The copyright year is fixed when the page loads (not read during render).
const CURRENT_YEAR = new Date().getFullYear();

/*
  FooterLogo: the official logo from /public/logo.png.
  The logo has dark navy text, which would be hard to read on the deep purple
  footer. So we place it inside a clean white rounded badge (a "pill").
  The logo is 1536 x 1024 (3:2). We fix only the height (h-14 = 56px) and use
  w-auto, so the browser keeps the right shape and the image stays crisp.
  The whole badge is a link back to the home page.
*/
function FooterLogo() {
  return (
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
        loading="lazy"
        className="h-14 w-auto"
      />
    </Link>
  );
}

// One column. `column.items` may hold links (label/to, or label/href) or text lines.
function FooterColumn({ column }) {
  return (
    <div>
      <h3 className="font-display text-lg font-bold text-white">{column.heading}</h3>
      {/* Small gold rule under each heading. */}
      <span className="mt-3 mb-5 block h-0.5 w-9 rounded-full bg-gold" aria-hidden="true" />

      <ul className="space-y-3 text-sm">
        {column.items.map((item, index) => {
          // Text line with an icon (used in the Contact column).
          if (item.text) {
            const Icon = item.icon;
            return (
              <li key={index} className="flex items-start gap-2.5 text-white/75">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <span>{item.text}</span>
              </li>
            );
          }

          // In-app link -> React Router handles it without reloading the page.
          if (item.to) {
            return (
              <li key={index}>
                <Link
                  to={item.to}
                  className="group inline-flex items-center gap-1 text-white/75 transition-colors hover:text-gold"
                >
                  {item.label}
                  <ArrowUpRight
                    className="h-3.5 w-3.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          }

          // Plain anchor (for example /#programs) -> a normal browser link.
          return (
            <li key={index}>
              <a
                href={item.href}
                className="group inline-flex items-center gap-1 text-white/75 transition-colors hover:text-gold"
              >
                {item.label}
                <ArrowUpRight
                  className="h-3.5 w-3.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                  aria-hidden="true"
                />
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="footer-texture relative mt-auto text-white">
      {/* Gold accent line along the top edge of the footer. */}
      <div className="h-1 w-full bg-gradient-to-r from-gold via-royal-soft to-gold" aria-hidden="true" />

      <div className="container-page py-14 sm:py-16">
        {/* Brand row: wordmark + short line on the left, social circles on the right. */}
        <RevealOnScroll className="flex flex-col gap-6 border-b border-white/10 pb-10 md:flex-row md:items-center md:justify-between">
          <div>
            <FooterLogo />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
              A place where tradition, technology and community meet. Open to every member of the
              city.
            </p>
          </div>

          <ul className="flex items-center gap-3" aria-label="Social links">
            {SOCIALS.map(({ label, icon: Icon }) => (
              <li key={label}>
                <a
                  href="/"
                  onClick={(event) => event.preventDefault()}
                  aria-label={label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/80 transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:bg-gold hover:text-royal-deep"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </RevealOnScroll>

        {/* The 3-column grid: Resources | Contact | Learn More. */}
        <div className="grid gap-10 py-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-14">
          {FOOTER_COLUMNS.map((column, index) => (
            <RevealOnScroll key={column.heading} delay={index * 0.08}>
              <FooterColumn column={column} />
            </RevealOnScroll>
          ))}
        </div>

        {/* Bottom bar. */}
        <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row">
          <p>© {CURRENT_YEAR} The City Library. All rights reserved.</p>
          <p>
            Built with care for readers, students and neighbours.
          </p>
        </div>
      </div>
    </footer>
  );
}
