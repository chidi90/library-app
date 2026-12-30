import { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, Search, SearchX, X } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import ResourceCard from '../components/ResourceCard';
import ResourceCardSkeleton from '../components/ResourceCardSkeleton';
import { RevealOnScroll, StaggerGroup, StaggerItem } from '../components/MotionPrimitives';

/*
  ResourcesPage.jsx — the public Library Catalog (/resources).

  What it does:
    1. Shows a search bar (title or author) with a 350 ms debounce.
    2. Shows category filter pills ("All" means no category filter).
    3. Asks the backend: GET /api/resources?search=...&category=...
    4. Draws one of four states: loading skeletons, an error + retry card,
       an empty message with "Clear Filters", or the animated grid of books.

  Two speed + correctness ideas are used here:
    - DEBOUNCE (350 ms): we wait until the visitor stops typing for 350 ms
      before we call the backend. Typing "ocean" sends ONE request instead
      of five. Details sit in the debounce effect below.
    - AbortController: every request carries a "cancel button". When the
      search or category changes, the cleanup ABORTS the old request, so a
      slow old answer can never overwrite a newer one. Details sit in the
      fetch effect below.
*/

// Category pills shown above the grid. "All" is special: it sends no filter.
const CATEGORIES = ['All', 'Fiction', 'Technology', 'Science', 'History', 'Biography'];

// How long we wait after the last key press before calling the backend.
const SEARCH_DEBOUNCE_MS = 350;

// How many pulsing cards we show while loading (fills a 3-column grid).
const SKELETON_COUNT = 6;

export default function ResourcesPage() {
  // searchInput     = exactly what is in the text box right now (updates on every key press).
  // debouncedSearch = the settled search text we actually send to the backend.
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  // The active category pill. 'All' means "do not send a category filter".
  const [category, setCategory] = useState('All');

  // Data + UI states.
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Bumping this number re-runs the fetch effect (used by the Retry button).
  const [reloadKey, setReloadKey] = useState(0);

  /*
    DEBOUNCE EFFECT
    Runs every time the visitor types. It starts a 350 ms timer that copies
    searchInput into debouncedSearch. If the visitor types again before the
    timer finishes, the cleanup clears the old timer and starts a new one.
    Result: debouncedSearch changes only after 350 ms of quiet typing, and
    the fetch effect below (which watches debouncedSearch) runs only then.
  */
  useEffect(() => {
    const timer = setTimeout(() => {
      // Trim spaces so "  ocean  " and "ocean" give the same search.
      setDebouncedSearch(searchInput.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchInput]);

  /*
    FETCH EFFECT
    Runs when the settled search, the category, or reloadKey changes.
    AbortController is like a "cancel" button attached to this one request:
      - The cleanup function (return () => controller.abort()) presses
        cancel when the effect runs again (new search/category) or when the
        page closes.
      - The aborted request may still reject, but we check
        controller.signal.aborted and simply ignore it. So an old, slow
        answer can never replace the fresh results on screen.
  */
  useEffect(() => {
    const controller = new AbortController();

    const loadResources = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await api.get('/resources', {
          // undefined params are skipped by Axios, so "All" sends no category.
          params: {
            search: debouncedSearch || undefined,
            category: category === 'All' ? undefined : category,
          },
          signal: controller.signal,
        });

        // The backend answers { success, count, data: [resources] }.
        setResources(Array.isArray(response.data?.data) ? response.data.data : []);
        setLoading(false);
      } catch (err) {
        // Aborted by us because a newer request started -> ignore quietly.
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err, 'Could not load the catalog. Please try again.'));
        setResources([]);
        setLoading(false);
      }
    };

    loadResources();

    // Cleanup: cancel this request when the effect runs again or unmounts.
    return () => controller.abort();
  }, [debouncedSearch, category, reloadKey]);

  // Clear the text box, the settled search and the category in one click.
  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('All');
  };

  // True when any filter is active. Used to show the "Clear Filters" button.
  const hasActiveFilters = searchInput !== '' || category !== 'All';

  // Retry: increase reloadKey so the fetch effect runs again.
  const retry = () => setReloadKey((previous) => previous + 1);

  const countLabel = `${resources.length} ${resources.length === 1 ? 'book' : 'books'} found`;

  return (
    <section className="container-page py-12 sm:py-16">
      {/* ---------- Page heading ---------- */}
      <RevealOnScroll className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow text-royal">
            <span className="h-px w-6 bg-gold" aria-hidden="true" />
            Explore the Shelves
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
            Library <em className="italic text-royal">Catalog</em>
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
            Search by title or author, filter by category, and open a book to request a loan or
            plan a visit.
          </p>
        </div>

        {/* Total count badge (only when the grid is showing real results). */}
        {!loading && !error && (
          <span className="pill pill-accent w-fit px-3 py-1.5 text-xs">{countLabel}</span>
        )}
      </RevealOnScroll>

      {/* ---------- Search + category filter panel ---------- */}
      <div className="mt-8 rounded-2xl border border-royal/15 bg-card p-4 shadow-soft sm:p-5">
        {/* Search bar */}
        <div className="relative" role="search">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by title or author…"
            aria-label="Search books by title or author"
            className="field-input py-3 pr-11 pl-11"
          />
          {/* Clear (x) button: only shown when the text box has text. */}
          {searchInput !== '' && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-royal-tint hover:text-royal"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Category pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          {CATEGORIES.map((item) => {
            const isActive = category === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={isActive}
                className={[
                  'cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-300',
                  isActive
                    ? 'bg-royal text-on-royal shadow-soft'
                    : 'border border-royal/15 bg-parchment text-muted hover:border-royal/40 hover:text-royal',
                ].join(' ')}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      {/* ---------- Results (announced to screen readers when they change) ---------- */}
      <div className="mt-8" aria-live="polite">
        {/* STATE 1: Loading -> pulsing skeleton cards in the same grid. */}
        {loading && (
          <div
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            role="status"
            aria-label="Loading books"
          >
            {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
              <ResourceCardSkeleton key={index} />
            ))}
          </div>
        )}

        {/* STATE 2: Error -> clean retry card with the backend message. */}
        {!loading && error && (
          <div className="mx-auto max-w-lg rounded-2xl border border-royal/15 bg-card p-8 text-center shadow-soft">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-tint text-royal">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-bold text-ink">
              We could not open the catalog
            </h2>
            <p className="alert-error mt-3 rounded-xl px-4 py-3 text-sm">{error}</p>
            <button type="button" onClick={retry} className="btn btn-primary mt-6">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        )}

        {/* STATE 3: Empty -> friendly message + Clear Filters. */}
        {!loading && !error && resources.length === 0 && (
          <div className="mx-auto max-w-lg rounded-2xl border border-royal/15 bg-card p-8 text-center shadow-soft">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-tint text-royal">
              <SearchX className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-bold text-ink">
              No books match your search
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Try a different title or author, or choose another category. The shelves are
              waiting for you.
            </p>
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="btn btn-primary mt-6">
                <X className="h-4 w-4" aria-hidden="true" />
                Clear Filters
              </button>
            )}
          </div>
        )}

        {/* STATE 4: Success -> staggered grid of real book cards. */}
        {!loading && !error && resources.length > 0 && (
          <StaggerGroup
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            stagger={0.07}
          >
            {resources.map((resource) => (
              <StaggerItem key={resource._id} className="h-full">
                <ResourceCard resource={resource} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        )}
      </div>
    </section>
  );
}
