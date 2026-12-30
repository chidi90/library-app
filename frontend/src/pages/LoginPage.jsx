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
} from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { getDefaultRouteFor, useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

/*
  LoginPage.jsx — the sign-in screen.

  Flow:
  1. The visitor types an email and password. We check them gently in the
     browser first (inline messages under each field).
  2. If the checks pass, AuthContext.login() calls POST /api/auth/login.
  3. On success we redirect:
       - to the page the guard was protecting (location.state.from), or
       - admins -> /admin, members -> /resources.
  4. On failure the backend's message (for example "Invalid email or
     password") appears in a red banner above the form.
*/

// Simple email shape check: something@something.something.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login, loading, isAuthenticated, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // The page a protected route sent us from (may be undefined).
  const from = location.state?.from;

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /*
    If an already logged-in visitor opens /login, send them on to where
    they belong. We wait for `loading` so a page refresh does not redirect
    before the saved token has been checked.
  */
  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate(from?.pathname || getDefaultRouteFor(user), { replace: true });
    }
  }, [loading, isAuthenticated, user, from, navigate]);

  // One field changed: update it and clear that field's error + banner.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setServerError('');
  };

  // Check the fields in the browser before we call the backend.
  const validate = () => {
    const nextErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'That email address does not look right.';
    }

    if (!form.password) {
      nextErrors.password = 'Please enter your password.';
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
      const loggedInUser = await login({
        email: form.email.trim(),
        password: form.password,
      });

      // Remember where the visitor wanted to go, or use the role default.
      const target = from?.pathname || getDefaultRouteFor(loggedInUser);
      navigate(target, { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error, 'Login failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Welcome back"
      title={
        <>
          Good to see you <em className="italic text-gold-hover">again</em>
        </>
      }
      subtitle="Sign in with the email you used to register. Your loans, visits and reading history are waiting."
      footer={
        <>
          New to the library?{' '}
          <Link
            to="/signup"
            state={{ from }}
            className="font-semibold text-royal transition-colors hover:text-gold-hover"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Error banner from the backend. It slides open and closed. */}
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

        {/* ---------- Password (with show / hide button) ---------- */}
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
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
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
          {errors.password && (
            <p id="password-error" className="error-text mt-1.5 text-xs font-medium">
              {errors.password}
            </p>
          )}
        </div>

        {/* ---------- Submit ---------- */}
        <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3.5">
          {submitting ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>

        <p className="text-center text-xs leading-relaxed text-muted">
          Library staff sign in here too and land on the admin dashboard.
        </p>
      </form>
    </AuthShell>
  );
}
