import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  Phone,
  UserRound,
} from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { getDefaultRouteFor, useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

/*
  SignupPage.jsx — create a new library account.

  The form checks every field in the browser BEFORE calling the backend:
    - name: at least 2 characters
    - email: looks like an email
    - phone: optional; if filled, 7–20 digits (and + - spaces brackets)
    - password: at least 6 characters (same rule as the backend)
    - confirm password: must match the password

  Then AuthContext.signup() calls POST /api/auth/signup. The backend creates
  a "member" account and logs us in at once with a token. New members go to
  the catalog.
*/

// Same simple email shape check used on the login page.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Optional phone: digits with common separators, 7 to 20 characters long.
const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

export default function SignupPage() {
  const { signup, loading, isAuthenticated, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // If a guard sent the visitor here from another page, remember it.
  const from = location.state?.from;

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? Go on to where you belong (waits for the token check).
  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate(from?.pathname || getDefaultRouteFor(user), { replace: true });
    }
  }, [loading, isAuthenticated, user, from, navigate]);

  // Update one field and clear its error + the banner.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setServerError('');
  };

  // Browser-side checks. Each message is short and tells the user what to do.
  const validate = () => {
    const nextErrors = {};
    const cleanName = form.name.trim();
    const cleanEmail = form.email.trim();
    const cleanPhone = form.phone.trim();

    if (!cleanName) {
      nextErrors.name = 'Please enter your name.';
    } else if (cleanName.length < 2) {
      nextErrors.name = 'Name must be at least 2 characters long.';
    }

    if (!cleanEmail) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(cleanEmail)) {
      nextErrors.email = 'That email address does not look right.';
    }

    if (cleanPhone && !PHONE_PATTERN.test(cleanPhone)) {
      nextErrors.phone = 'Phone must be 7 to 20 digits. You can use +, - or spaces.';
    }

    if (!form.password) {
      nextErrors.password = 'Please choose a password.';
    } else if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters long.';
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Please type your password again.';
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    return nextErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const foundErrors = validate();
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) return;

    setSubmitting(true);
    setServerError('');

    try {
      const newUser = await signup({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });

      // New accounts are members -> catalog. A guard's `from` wins if present.
      const target = from?.pathname || getDefaultRouteFor(newUser);
      navigate(target, { replace: true });
    } catch (error) {
      setServerError(
        getErrorMessage(error, 'We could not create your account. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Join the library"
      title={
        <>
          Your card, <em className="italic text-gold-hover">in seconds</em>
        </>
      }
      subtitle="Create a free account to search the catalog, request loans and book a seat in the reading room."
      footer={
        <>
          Already a member?{' '}
          <Link
            to="/login"
            state={{ from }}
            className="font-semibold text-royal transition-colors hover:text-gold-hover"
          >
            Sign in here
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Error banner from the backend (for example "email already exists"). */}
        <AnimatePresence initial={false}>
          {serverError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              {/* .alert-error reads its colours from the theme variables, so
                  the banner is readable in both Wood and Emerald. */}
              <div
                role="alert"
                className="alert-error flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ---------- Full name ---------- */}
        <div>
          <label htmlFor="name" className="field-label">
            Full name
          </label>
          <div className="relative">
            <UserRound
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Ama Mensah"
              value={form.name}
              onChange={handleChange}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
              className={`field-input pl-11 ${errors.name ? 'field-input-error' : ''}`}
            />
          </div>
          {errors.name && (
            <p id="name-error" className="error-text mt-1.5 text-xs font-medium">
              {errors.name}
            </p>
          )}
        </div>

        {/* ---------- Email ---------- */}
        <div>
          <label htmlFor="email" className="field-label">
            Email address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={`field-input pl-11 ${errors.email ? 'field-input-error' : ''}`}
            />
          </div>
          {errors.email && (
            <p id="email-error" className="error-text mt-1.5 text-xs font-medium">
              {errors.email}
            </p>
          )}
        </div>

        {/* ---------- Phone (optional) ---------- */}
        <div>
          <label htmlFor="phone" className="field-label">
            Phone number <span className="font-normal text-muted">(optional)</span>
          </label>
          <div className="relative">
            <Phone
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+234 800 000 0000"
              value={form.phone}
              onChange={handleChange}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'phone-error' : undefined}
              className={`field-input pl-11 ${errors.phone ? 'field-input-error' : ''}`}
            />
          </div>
          {errors.phone && (
            <p id="phone-error" className="error-text mt-1.5 text-xs font-medium">
              {errors.phone}
            </p>
          )}
        </div>

        {/* ---------- Password ---------- */}
        <div>
          <label htmlFor="password" className="field-label">
            Password
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={form.password}
              onChange={handleChange}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : 'password-hint'}
              className={`field-input pr-12 pl-11 ${errors.password ? 'field-input-error' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute top-1/2 right-3 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-royal-tint hover:text-royal"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p id="password-error" className="error-text mt-1.5 text-xs font-medium">
              {errors.password}
            </p>
          ) : (
            <p id="password-hint" className="mt-1.5 text-xs text-muted">
              Use at least 6 characters.
            </p>
          )}
        </div>

        {/* ---------- Confirm password ---------- */}
        <div>
          <label htmlFor="confirmPassword" className="field-label">
            Confirm password
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Type your password again"
              value={form.confirmPassword}
              onChange={handleChange}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
              className={`field-input pl-11 ${errors.confirmPassword ? 'field-input-error' : ''}`}
            />
          </div>
          {errors.confirmPassword && (
            <p id="confirmPassword-error" className="error-text mt-1.5 text-xs font-medium">
              {errors.confirmPassword}
            </p>
          )}
        </div>

        {/* ---------- Submit ---------- */}
        <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3.5">
          {submitting ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating your account…
            </>
          ) : (
            <>
              Create my account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>

        <p className="text-center text-xs leading-relaxed text-muted">
          Members can hold up to 3 active loans and book 10-seat visit slots.
        </p>
      </form>
    </AuthShell>
  );
}
