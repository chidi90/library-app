import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import api, {
  AUTH_EXPIRED_EVENT,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../services/api';

/*
  AuthContext.jsx — the app's memory of WHO is logged in.

  Think of it as the library card desk. Any page can ask this file:
    "Is someone logged in? Are they an admin? Please log me in / out."
  It stores the answer in one place and shares it with the whole app through
  React Context, so we never pass user data down through many components.

  Saved session:
  - The token (the digital ID card) lives in localStorage under TOKEN_STORAGE_KEY.
  - A copy of the user's details lives under USER_STORAGE_KEY so a page refresh
    can show the name right away. When the app loads, we still verify the token
    with the backend (GET /api/users/profile) to be sure it is valid.
*/

const AuthContext = createContext(null);

// The backend returns the user as { id, ... } on login/signup, but the
// profile route returns a full Mongoose document with _id. This helper
// gives us one clean shape everywhere: always `id`.
const normalizeUser = (rawUser) => {
  if (!rawUser) return null;
  return {
    id: rawUser.id || rawUser._id,
    name: rawUser.name,
    email: rawUser.email,
    phone: rawUser.phone || '',
    role: rawUser.role,
    isActive: rawUser.isActive ?? true,
  };
};

// Read the cached user once, when the app starts.
const readCachedUser = () => {
  try {
    const saved = localStorage.getItem(USER_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    // If the saved text is broken for any reason, ignore it.
    return null;
  }
};

// Where should a logged-in user land by default? Admins -> dashboard,
// members -> catalog.
export const getDefaultRouteFor = (user) =>
  user?.role === 'admin' ? '/admin' : '/resources';

export function AuthProvider({ children }) {
  // `user` is null when logged out, or a safe user object.
  const [user, setUser] = useState(readCachedUser);
  // `token` is the JWT string, or null.
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  // `loading` is true only while we check the saved token on first page load.
  // Route guards wait for this to be false before they redirect.
  const [loading, setLoading] = useState(true);

  /*
    saveSession: writes the session to state AND localStorage together,
    so the screen and the saved copy never disagree.
  */
  const saveSession = useCallback((nextUser, nextToken) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    setToken(nextToken);
  }, []);

  /*
    clearSession: forgets the user everywhere (used by logout and by the
    "token expired" listener below).
  */
  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
    setToken(null);
  }, []);

  /*
    refreshUser: asks the backend "who am I?" using the saved token.
    Route: GET /api/users/profile (the token is added by api.js).
    - Success: we trust the fresh data and update the saved user.
    - 401: api.js removes the session and fires AUTH_EXPIRED_EVENT, which
      triggers clearSession below.
    - Network error: we keep the cached user so a short backend restart does
      not log the visitor out for no reason.
  */
  const refreshUser = useCallback(async () => {
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken) {
      return null;
    }

    try {
      const response = await api.get('/users/profile');
      const freshUser = normalizeUser(response.data.data.user);
      if (!freshUser) return null;
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(freshUser));
      setUser(freshUser);
      setToken(savedToken);
      return freshUser;
    } catch {
      return null;
    }
  }, []);

  /*
    On first load: verify the saved token once.
    `cancelled` stops the update if the component unmounts mid-request
    (React StrictMode runs effects twice in development).
  */
  useEffect(() => {
    let cancelled = false;

    const verifySavedToken = async () => {
      await refreshUser();
      if (!cancelled) {
        setLoading(false);
      }
    };

    verifySavedToken();
    return () => {
      cancelled = true;
    };
  }, [refreshUser]);

  /*
    Listen for the "token expired" event from api.js.
    When it fires, the stored session is already deleted; we just clear
    the React state so guards and the navbar update at once.
  */
  useEffect(() => {
    const handleExpired = () => clearSession();
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, [clearSession]);

  /*
    login: POST /api/auth/login with email + password.
    The backend answers { data: { user, token } }.
    We save both and return the user so the page can redirect by role.
    Errors are thrown to the page, which shows the message in a banner.
  */
  const login = useCallback(
    async ({ email, password }) => {
      const response = await api.post('/auth/login', { email, password });
      const { user: rawUser, token: newToken } = response.data.data;
      const nextUser = normalizeUser(rawUser);
      saveSession(nextUser, newToken);
      return nextUser;
    },
    [saveSession]
  );

  /*
    signup: POST /api/auth/signup with name, email, password and optional phone.
    New accounts are always "member" (the backend enforces this).
    The backend logs us in right away by returning a token.
  */
  const signup = useCallback(
    async ({ name, email, password, phone }) => {
      const response = await api.post('/auth/signup', {
        name,
        email,
        password,
        phone: phone || undefined, // Empty text -> send nothing.
      });
      const { user: rawUser, token: newToken } = response.data.data;
      const nextUser = normalizeUser(rawUser);
      saveSession(nextUser, newToken);
      return nextUser;
    },
    [saveSession]
  );

  /*
    logout: forget the session. No backend call is needed because JWTs are
    stateless: the token simply stops being sent. (Short-lived tokens should
    still be used in production; see the backend notes.)
  */
  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  // Derived values: computed from state, never stored twice.
  const isAuthenticated = Boolean(token && user);
  const isAdmin = Boolean(user && user.role === 'admin');

  /*
    useMemo keeps the context value the same object unless one of its parts
    changes. That stops every consumer from re-rendering on unrelated renders.
  */
  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated,
      isAdmin,
      login,
      signup,
      logout,
      refreshUser,
    }),
    [user, token, loading, isAuthenticated, isAdmin, login, signup, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/*
  useAuth: the small hook every component uses to read the context.
  Throwing a clear error when used outside <AuthProvider> makes mistakes
  easy to find.
*/
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}
