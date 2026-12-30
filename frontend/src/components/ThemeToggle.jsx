import { motion } from 'framer-motion';
import { BookOpen, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/*
  ThemeToggle.jsx — the animated pill that switches the site's look.

  Two icons live inside one rounded pill:
    - left  : BookOpen  -> Classic Wood Library (light)
    - right : Sparkles  -> Obsidian Emerald (dark neon glass)

  A small round "knob" slides to the active side with a spring animation
  (Framer Motion). The knob sits BEHIND the icons, and the active icon
  switches to a contrasting colour so it stays easy to see.

  Accessibility:
    - role="switch" + aria-checked tells screen readers this is an on/off
      style switch and whether Emerald is active.
    - aria-label and title both say what the NEXT click will do, for example
      "Switch to Wood Library UI".
    - It is a real <button>, so the Tab key and Enter/Space work for free.
*/

// Pill size maths (kept as simple numbers so the knob travel is easy to adjust):
// The button is 76px wide with 6px padding on each side. The knob is 28px wide.
// Free space for the knob to travel = 76 - 6 - 6 - 28 = 36px.
const KNOB_TRAVEL = 36;

export default function ThemeToggle({ className = '' }) {
  const { isEmerald, toggleTheme } = useTheme();

  // The label describes the action of the click, as good buttons should.
  const nextThemeLabel = isEmerald
    ? 'Switch to Wood Library UI'
    : 'Switch to Obsidian Emerald UI';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isEmerald}
      aria-label={nextThemeLabel}
      title={nextThemeLabel}
      onClick={toggleTheme}
      className={[
        'relative inline-flex h-10 w-[76px] shrink-0 cursor-pointer items-center rounded-full border p-1.5 transition-colors duration-300',
        isEmerald
          ? 'border-royal/45 bg-royal-tint hover:border-royal'
          : 'border-royal/20 bg-royal-tint hover:border-royal/50',
        className,
      ].join(' ')}
    >
      <span className="relative flex h-full w-full items-center justify-between">
        {/* The sliding knob. It starts on the left (Wood) and moves right (Emerald). */}
        <motion.span
          className="absolute top-0 left-0 z-0 flex h-7 w-7 items-center justify-center rounded-full bg-royal shadow-soft"
          initial={false}
          animate={{ x: isEmerald ? KNOB_TRAVEL : 0 }}
          transition={{ type: 'spring', stiffness: 480, damping: 32 }}
          aria-hidden="true"
        />

        {/* Left icon: BookOpen (Wood Library). Bright on the knob when Wood is active. */}
        <BookOpen
          className={[
            'relative z-10 ml-1.5 h-4 w-4 transition-colors duration-300',
            isEmerald ? 'text-royal/55' : 'text-on-royal',
          ].join(' ')}
          aria-hidden="true"
        />

        {/* Right icon: Sparkles (Obsidian Emerald). Bright on the knob when Emerald is active. */}
        <Sparkles
          className={[
            'relative z-10 mr-1.5 h-4 w-4 transition-colors duration-300',
            isEmerald ? 'text-on-royal' : 'text-royal/55',
          ].join(' ')}
          aria-hidden="true"
        />
      </span>
    </button>
  );
}
