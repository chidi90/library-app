import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

/*
  AmbientGlowBackground.jsx — the soft "living" backdrop behind every page.

  When the Obsidian Emerald theme is active, it paints a few big, blurry
  emerald light pools that drift slowly behind the content. That is what
  gives the dark theme its neon-glass depth.

  When the Wood Library theme is active, it paints NOTHING. The warm
  parchment background from the CSS stays clean and calm.

  Why it sits in App.jsx (not in one page):
    One fixed element covers every route (Home, Login, Signup, Catalog ...),
    so the glow does not restart or flicker when the page changes.

  Why "-z-10" and "pointer-events-none":
    -z-10 pushes it behind the page content (the page itself is transparent
    in the areas that should show the glow), and pointer-events-none means
    it never blocks clicks or text selection.
*/
export default function AmbientGlowBackground() {
  const { isEmerald } = useTheme();

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden="true"
    >
      {/* AnimatePresence fades the glow in and out smoothly when the theme changes. */}
      <AnimatePresence>
        {isEmerald && (
          <motion.div
            key="emerald-glow"
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            {/* Top-left emerald pool. Drifts right and down, then returns. */}
            <motion.div
              className="absolute -top-40 -left-32 h-[36rem] w-[36rem] rounded-full bg-[radial-gradient(circle,rgba(0,229,118,0.26),transparent_65%)] blur-3xl"
              animate={{ x: [0, 52, 0], y: [0, 38, 0], scale: [1, 1.12, 1] }}
              transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Top-right forest-green pool. Moves in the opposite direction. */}
            <motion.div
              className="absolute -top-24 -right-28 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,rgba(22,163,74,0.3),transparent_65%)] blur-3xl"
              animate={{ x: [0, -42, 0], y: [0, 46, 0], scale: [1, 1.16, 1] }}
              transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Bottom-centre emerald pool. Slower, for gentle depth. */}
            <motion.div
              className="absolute -bottom-56 left-1/3 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(0,229,118,0.18),transparent_68%)] blur-3xl"
              animate={{ x: [0, 44, 0], y: [0, -30, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
