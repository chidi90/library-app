import { motion } from 'framer-motion';

/*
  MotionPrimitives.jsx — small, reusable motion building blocks.

  WHY this file exists:
  If every page writes its own animation values, the app soon feels messy:
  one card fades in over 0.3s, another over 0.9s, one slides from the left,
  another from the right. Here we define the shared "house style" once:

    - EASE_OUT      : a smooth, editorial ease curve used everywhere.
    - VIEWPORT_ONCE : an element animates the FIRST time it scrolls into view,
                      then stays still (no annoying repeat animations).
    - fadeUp        : the shared "rise + fade" variant used by StaggerItem.
    - revealViewport: viewport settings for whileInView (15% visible = start).

  Components:
    - RevealOnScroll: wrap any block to fade and glide up when it enters view.
    - StaggerGroup + StaggerItem: for lists and grids; children appear one
      after another with a small delay between them.
    - HoverCard: a gentle lift + shadow on hover for interactive cards.
    - PageTransition: the fade + slight slide used when the route changes.
*/

// A smooth deceleration curve. Fast start, soft landing: feels premium.
export const EASE_OUT = [0.22, 1, 0.36, 1];

// Animate only once, when at least 15% of the element is on screen.
export const VIEWPORT_ONCE = { once: true, amount: 0.15 };

// Shared fade-up variants. A "variant" is simply a named animation state.
export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EASE_OUT },
  },
};

// Container variants: animate the children one after another.
export const staggerContainer = (stagger = 0.09, delay = 0) => ({
  hidden: {},
  show: {
    transition: {
      staggerChildren: stagger,
      delayChildren: delay,
    },
  },
});

/*
  RevealOnScroll
  Wraps one block (a heading, a card, a paragraph).
  `delay` lets you choreograph a few blocks in a row: 0, 0.1, 0.2 ...
*/
export function RevealOnScroll({
  children,
  className = '',
  delay = 0,
  y = 24,
  duration = 0.65,
  once = true,
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ ...VIEWPORT_ONCE, once }}
      transition={{ duration, ease: EASE_OUT, delay }}
    >
      {children}
    </motion.div>
  );
}

/*
  StaggerGroup
  A wrapper that controls the timing for its StaggerItem children.
  Put it around a grid or a list. Each direct <StaggerItem> child will
  glide up one after the other.
*/
export function StaggerGroup({
  children,
  className = '',
  stagger = 0.09,
  delay = 0,
  ...rest
}) {
  return (
    <motion.div
      className={className}
      variants={staggerContainer(stagger, delay)}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT_ONCE}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/*
  StaggerItem
  One child inside a StaggerGroup. It reads its timing from the group.
  Because it does not set `initial` itself, the parent group stays in charge.
*/
export function StaggerItem({ children, className = '', ...rest }) {
  return (
    <motion.div className={className} variants={fadeUp} {...rest}>
      {children}
    </motion.div>
  );
}

/*
  HoverCard
  The same lift-on-hover card used across the site.
  - whileHover lifts the card 4px (roughly Tailwind's -translate-y-1).
  - A spring transition makes the lift feel physical, not robotic.
  - Tailwind classes on the element can add border and shadow glow.
*/
export function HoverCard({ children, className = '', lift = -4, ...rest }) {
  return (
    <motion.div
      className={className}
      whileHover={{ y: lift }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/*
  PageTransition
  The shared wrapper for a whole page.
  MainLayout puts it inside <AnimatePresence>, so React Router waits for the
  old page to fade out, then the new page fades in:
      in  -> opacity 0 -> 1, y 14 -> 0
      out -> opacity 1 -> 0, y 0 -> -8
*/
export function PageTransition({ children, className = '' }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.32, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}
