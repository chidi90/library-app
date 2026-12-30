import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

/*
  ThemeContext.jsx — one small "switchboard" for the whole site's look.

  The app has TWO complete looks that share the SAME pages:

    'wood'    -> Classic Wood Library: warm parchment, white cards, purple ink.
    'emerald' -> Obsidian Emerald: deep black-green glass, neon emerald glow.

  How it works (simple analogy):
  Think of the whole website as a house with smart light bulbs. We do not
  build a second house for night mode. We only flip one switch on the wall.
  That switch is the `data-theme` attribute on the <html> element:

      <html data-theme="wood">      or      <html data-theme="emerald">

  Our CSS variables in index.css read that attribute and change the colours,
  shadows and heading font. Every page uses the same variable names, so no
  page needs a copy for each theme.

  What this file gives the rest of the app:
    theme       -> 'wood' or 'emerald' (the current choice)
    isEmerald   -> true when the dark emerald theme is active
    isWood      -> true when the light wood theme is active
    toggleTheme -> flips to the other theme (used by the Navbar toggle)
    setTheme    -> jumps straight to a named theme ('wood' or 'emerald')

  The choice is saved in localStorage under 'city-library-theme', so a page
  refresh (or a new browser tab) remembers what the visitor picked.
*/

// The key used in localStorage. Kept as a constant so it is never mistyped.
export const THEME_STORAGE_KEY = 'city-library-theme';

// The only two theme names the app accepts.
export const THEMES = {
  WOOD: 'wood',
  EMERALD: 'emerald',
};

// First-time visitors start with the classic light Wood Library look.
const DEFAULT_THEME = THEMES.WOOD;

/*
  readStoredTheme
  Reads the saved theme from localStorage and returns a safe value.
  If nothing is saved, or the saved text is not one of our two names,
  it falls back to DEFAULT_THEME. "try / catch" keeps the app safe when
  a browser blocks localStorage (for example in strict privacy modes).
*/
function readStoredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === THEMES.WOOD || saved === THEMES.EMERALD) {
      return saved;
    }
  } catch {
    // localStorage is not available -> use the default.
  }
  return DEFAULT_THEME;
}

// The React context object. Components read it with the useTheme() hook below.
const ThemeContext = createContext(undefined);

/*
  ThemeProvider
  Sits near the top of the app (in App.jsx) and wraps every page.
  It owns the `theme` state and keeps TWO things in sync with it:
    1. localStorage  -> so the choice survives a refresh.
    2. <html data-theme="...">  -> so the CSS variables switch instantly.
*/
export function ThemeProvider({ children }) {
  /*
    The theme is created once, on the very first render.
    We also set the data-theme attribute right here so the first paint
    already uses the right colours (on top of the tiny script in index.html,
    this makes sure React and the HTML always agree).
  */
  const [theme, setThemeState] = useState(() => {
    const initialTheme = readStoredTheme();
    document.documentElement.setAttribute('data-theme', initialTheme);
    return initialTheme;
  });

  /*
    Whenever `theme` changes (including the first mount), we:
    - update the data-theme attribute so CSS variables switch, and
    - save the choice to localStorage so it persists.
    This effect runs AFTER the page paints, which is fine because the
    attribute was already set during the first render above.
  */
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // If saving fails, the theme still works for this visit.
    }
  }, [theme]);

  /*
    setTheme: change to a named theme. We ignore unknown names so a typo
    or bad value can never break the CSS. useCallback keeps the function
    reference stable, which keeps the memoized context value stable too.
  */
  const setTheme = useCallback((nextTheme) => {
    if (nextTheme === THEMES.WOOD || nextTheme === THEMES.EMERALD) {
      setThemeState(nextTheme);
    }
  }, []);

  /*
    toggleTheme: flip between the two themes. The "previous =>" form asks
    React for the latest value, so quick double-clicks always work correctly.
  */
  const toggleTheme = useCallback(() => {
    setThemeState((previous) =>
      previous === THEMES.WOOD ? THEMES.EMERALD : THEMES.WOOD
    );
  }, []);

  /*
    The context value is memoized with useMemo. It is rebuilt only when the
    theme or one of the callbacks changes. That prevents every consumer of
    useTheme() from re-rendering for no reason when something else updates.
  */
  const value = useMemo(
    () => ({
      theme,
      isEmerald: theme === THEMES.EMERALD,
      isWood: theme === THEMES.WOOD,
      toggleTheme,
      setTheme,
    }),
    [theme, toggleTheme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/*
  useTheme
  The small hook every component uses to read or change the theme.
  If a component forgets to sit inside <ThemeProvider>, we throw a clear
  error right away instead of showing a confusing blank screen.
*/
export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used inside a <ThemeProvider>.');
  }
  return context;
}
