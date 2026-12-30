import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Hash,
  Loader2,
  PenLine,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { BookCover } from '../components/ResourceCard';
import { RevealOnScroll } from '../components/MotionPrimitives';

/*
  ResourceDetailPage.jsx — one public book (/resources/:id).

  It does three jobs:
    1. Fetch the book: GET /api/resources/:id (with an AbortController so
       leaving the page early cancels the request safely).
    2. Show the full catalog card: title, author, category, ISBN, description,
       and an Availability card with a progress bar.
    3. Show a ROLE-AWARE action panel:
         - Visitor (not signed in) -> "Sign in to Borrow or Reserve a Visit"
         - Member (signed in)      -> Request Loan (POST /api/loans) +
                                      Book Visit With This Book
         - Admin                   -> a short note + link to /admin

  Why the panel checks roles on the screen: it is good UX, so each person
  sees only the buttons that make sense for them. The REAL safety still
  lives on the backend (protect + authorize + loan rules).
*/

// Placeholder layout shown while the book is loading.
function DetailSkeleton() {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]" aria-hidden="true">
      <div className="overflow-hidden rounded-3xl border border-royal/10 bg-card shadow-soft">
        <div className="skeleton h-56 w-full rounded-none sm:h-64" />
        <div className="space-y-3 p-6 sm:p-8">
          <div className="skeleton h-8 w-3/4" />
          <div className="skeleton h-4 w-1/3" />
          <div className="skeleton h-4 w-1/4" />
          <div className="skeleton mt-6 h-3.5 w-full" />
          <div className="skeleton h-3.5 w-full" />
          <div className="skeleton h-3.5 w-2/3" />
        </div>
      </div>
      <div className="space-y-6">
        <div className="rounded-2xl border border-royal/10 bg-card p-6 shadow-soft">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton mt-4 h-8 w-2/3" />
          <div className="skeleton mt-5 h-2.5 w-full rounded-full" />
          <div className="skeleton mt-4 h-3.5 w-4/5" />
        </div>
        <div className="rounded-2xl border border-royal/10 bg-card p-6 shadow-soft">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton mt-4 h-11 w-full rounded-lg" />
          <div className="skeleton mt-3 h-11 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export default function ResourceDetailPage() {
  // Read the book ID from the URL: /resources/:id
  const { id } = useParams();
  const location = useLocation();
  const { isAuthenticated, isAdmin } = useAuth();

  // Data + UI states for the page load.
  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  /*
    State for the "Request Loan" action (members only). We save the book ID
    next to the loan state so a success or error banner only belongs to the
    book it was created for. That way, opening another book never needs an
    extra effect to clear old messages.
  */
  const [loanRequest, setLoanRequest] = useState({
    resourceId: null,
    submitting: false,
    success: false,
    error: null,
  });

  // Read the loan state only when it belongs to the book on screen.
  const isSameBook = loanRequest.resourceId === id;
  const submitting = isSameBook && loanRequest.submitting;
  const loanSuccess = isSameBook && loanRequest.success;
  const loanError = isSameBook ? loanRequest.error : null;

  /*
    FETCH EFFECT
    Runs when the URL ID changes or when Retry is pressed.
    The AbortController cancels the request if the visitor leaves the page
    or opens another book before the answer arrives, so a late answer can
    never show the wrong book.
  */
  useEffect(() => {
    const controller = new AbortController();

    const loadResource = async () => {
      setLoading(true);
      setError(null);
      setNotFound(false);
      setResource(null);

      try {
        const response = await api.get(`/resources/${id}`, {
          signal: controller.signal,
        });
        setResource(response.data?.data?.resource || null);
        setLoading(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        // 404 means: bad ID, deleted book, or an unpublished draft.
        setNotFound(err.response?.status === 404);
        setError(getErrorMessage(err, 'Could not load this book. Please try again.'));
        setLoading(false);
      }
    };

    loadResource();

    return () => controller.abort();
  }, [id, reloadKey]);

  /*
    handleRequestLoan: member clicks "Request Loan".
    Route: POST /api/loans with { resourceId }.
    The backend checks every rule (published, copies, 3-loan limit, duplicate)
    and sends back either:
      - 201 -> show the green success alert, or
      - 400 -> show the EXACT backend message in the red alert.
  */
  const handleRequestLoan = async () => {
    if (!resource || submitting || loanSuccess) return;

    const bookId = resource._id;
    setLoanRequest({ resourceId: bookId, submitting: true, success: false, error: null });

    try {
      await api.post('/loans', { resourceId: bookId });
      setLoanRequest({ resourceId: bookId, submitting: false, success: true, error: null });
    } catch (err) {
      setLoanRequest({
        resourceId: bookId,
        submitting: false,
        success: false,
        error: getErrorMessage(err, 'Could not submit your loan request. Please try again.'),
      });
    }
  };

  const retry = () => setReloadKey((previous) => previous + 1);

  // Shared "Back to Catalog" link used at the top of every state.
  const backLink = (
    <Link
      to="/resources"
      className="inline-flex items-center gap-2 text-sm font-semibold text-royal transition-colors duration-300 hover:text-gold-hover"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back to Catalog
    </Link>
  );

  return (
    <section className="container-page py-10 sm:py-14">
      {backLink}

      {/* ---------- Loading ---------- */}
      {loading && <DetailSkeleton />}

      {/* ---------- Error / 404 ---------- */}
      {!loading && error && (
        <RevealOnScroll className="mx-auto mt-8 max-w-lg rounded-3xl border border-royal/15 bg-card p-8 text-center shadow-soft sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-tint text-royal">
            {notFound ? (
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            )}
          </span>
          <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">
            {notFound ? 'Book not found' : 'Could not load this book'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {notFound
              ? 'This book is not in the public catalog. It may be unpublished, or the link has a small typo.'
              : error}
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            {!notFound && (
              <button type="button" onClick={retry} className="btn btn-primary">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </button>
            )}
            <Link to="/resources" className={notFound ? 'btn btn-primary' : 'btn btn-outline'}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Catalog
            </Link>
          </div>
        </RevealOnScroll>
      )}

      {/* ---------- Success: the book details ---------- */}
      {!loading && !error && resource && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
          {/* ===== LEFT: full catalog card ===== */}
          <RevealOnScroll className="overflow-hidden rounded-3xl border border-royal/15 bg-card shadow-soft">
            {/* Cover with a gold spine and the category pill on top. */}
            <div className="relative">
              <BookCover
                key={resource._id}
                resource={resource}
                className="h-56 w-full sm:h-64"
                iconClassName="h-20 w-20"
              />
              <span className="absolute top-0 left-0 h-full w-2 bg-gold" aria-hidden="true" />
              <span className="pill pill-accent absolute top-5 right-5 shadow-soft">
                {resource.category}
              </span>
            </div>

            <div className="p-6 sm:p-8">
              <h1 className="font-display text-3xl leading-tight font-bold text-ink sm:text-4xl">
                {resource.title}
              </h1>

              <p className="mt-3 inline-flex items-center gap-2 text-base text-muted">
                <PenLine className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <span>
                  by <span className="font-semibold text-ink">{resource.author}</span>
                </span>
              </p>

              {/* ISBN is optional in the database, so show it only when present. */}
              {resource.isbn && (
                <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted">
                  <Hash className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  ISBN: <span className="font-medium text-ink">{resource.isbn}</span>
                </p>
              )}

              <div className="mt-6 border-t border-royal/10 pt-6">
                <h2 className="eyebrow text-royal">About this book</h2>
                {/* whitespace-pre-line keeps any line breaks typed by the admin. */}
                <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line text-ink/85">
                  {resource.description}
                </p>
              </div>
            </div>
          </RevealOnScroll>

          {/* ===== RIGHT: availability + role-aware action panel ===== */}
          <div className="space-y-6 lg:sticky lg:top-24">
            {/* ---- Availability card ---- */}
            <RevealOnScroll
              delay={0.08}
              className="rounded-2xl border border-royal/15 bg-card p-6 shadow-soft"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="eyebrow text-royal">Availability</span>
                {resource.availableCopies > 0 ? (
                  <span className="pill pill-success">On the shelf</span>
                ) : (
                  <span className="pill pill-danger">Out of Stock</span>
                )}
              </div>

              <p className="mt-3 font-display text-3xl font-bold text-ink">
                {resource.availableCopies}
                <span className="ml-1.5 text-base font-medium text-muted">
                  of {resource.totalCopies} copies on the shelf
                </span>
              </p>

              {/*
                Progress bar: the width is the percentage of copies on the shelf.
                A step-by-step width change (transition-[width]) makes the bar
                glide instead of jumping. role="progressbar" helps screen readers.
              */}
              <div
                className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-royal/10"
                role="progressbar"
                aria-label="Copies available on the shelf"
                aria-valuemin={0}
                aria-valuemax={resource.totalCopies}
                aria-valuenow={resource.availableCopies}
              >
                <div
                  className="h-full rounded-full bg-royal transition-[width] duration-700 ease-out"
                  style={{
                    width: `${Math.round(
                      (resource.availableCopies / Math.max(resource.totalCopies, 1)) * 100
                    )}%`,
                  }}
                />
              </div>

              <p className="mt-3 text-xs leading-relaxed text-muted">
                {resource.availableCopies > 0
                  ? 'Request a loan and a librarian will review it. Copies leave the shelf only after approval.'
                  : 'All copies are out right now. You can still book a visit to read this book in the library.'}
              </p>
            </RevealOnScroll>

            {/* ---- Action panel ---- */}
            <RevealOnScroll
              delay={0.14}
              className="rounded-2xl border border-royal/15 bg-card p-6 shadow-soft"
            >
              <span className="eyebrow text-gold-hover">Borrow or Visit</span>

              {/* ROLE 1: Admin -> small note + dashboard link. */}
              {isAdmin && (
                <>
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-gold-tint px-4 py-3 text-sm text-ink">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-hover" aria-hidden="true" />
                    <p>
                      You are viewing this book as <strong>Admin</strong>. Members use this page
                      to request loans; staff manage books from the dashboard.
                    </p>
                  </div>
                  <Link to="/admin" className="btn btn-primary mt-4 w-full">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Open Admin Dashboard
                  </Link>
                </>
              )}

              {/* ROLE 2: Visitor -> sign in call to action. */}
              {!isAuthenticated && !isAdmin && (
                <>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    Sign in with your library card to request a loan or reserve a visit for this
                    book.
                  </p>
                  {/*
                    `state={{ from: location }}` lets LoginPage send the visitor
                    back to THIS book after a successful sign-in.
                  */}
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="btn btn-primary mt-4 w-full"
                  >
                    Sign in to Borrow or Reserve a Visit
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <p className="mt-3 text-center text-sm text-muted">
                    New to the library?{' '}
                    <Link
                      to="/signup"
                      state={{ from: location }}
                      className="font-semibold text-royal hover:underline"
                    >
                      Create a free account
                    </Link>
                  </p>
                </>
              )}

              {/* ROLE 3: Member -> Request Loan + Book Visit. */}
              {isAuthenticated && !isAdmin && (
                <>
                  {/*
                    The button is disabled in three cases:
                    - a request is being sent (stops double clicks),
                    - the request already succeeded (one active loan per book),
                    - no copies are on the shelf.
                  */}
                  <button
                    type="button"
                    onClick={handleRequestLoan}
                    disabled={
                      submitting || loanSuccess || resource.availableCopies === 0
                    }
                    className="btn btn-primary mt-4 w-full"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Submitting Request…
                      </>
                    ) : loanSuccess ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Request Submitted
                      </>
                    ) : (
                      <>
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        Request Loan
                      </>
                    )}
                  </button>

                  {resource.availableCopies === 0 && !loanSuccess && (
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      No copies are on the shelf right now, so the loan button is turned off.
                    </p>
                  )}

                  {/* Success alert (role="status" lets screen readers announce it). */}
                  {loanSuccess && (
                    <div
                      role="status"
                      className="alert-success mt-4 flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">Loan request submitted! Status: Pending</p>
                        <p className="mt-1">
                          A librarian will review your request soon.
                        </p>
                        {/* Our My Loans route is /loans (registered in App.jsx). */}
                        <Link
                          to="/loans"
                          className="mt-2 inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                        >
                          View my loans
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  )}

                  {/* Error alert: shows the EXACT backend message (dup loan, 3-loan limit...). */}
                  {loanError && (
                    <div
                      role="alert"
                      className="alert-error mt-4 flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <p>{loanError}</p>
                    </div>
                  )}

                  {/*
                    Visit link uses our existing /book-visit route with the
                    resourceId as a query param. Module 9's BookVisitPage will
                    read ?resourceId=... and pre-select this book.
                  */}
                  <Link
                    to={`/book-visit?resourceId=${resource._id}`}
                    className="btn btn-outline mt-3 w-full"
                  >
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    Book Visit With This Book
                  </Link>
                </>
              )}
            </RevealOnScroll>
          </div>
        </div>
      )}
    </section>
  );
}
