import axios from 'axios';

/*
  api.js — the ONE place that talks to our backend.

  Think of it as the library's front desk.
  Every page that needs data sends its request through this file, so we only
  write the backend address, the login token logic, and the error handling once.
*/

// The backend address comes from frontend/.env -> VITE_API_URL.
// Vite only exposes variables that start with VITE_, and only through
// import.meta.env. We never hardcode the URL in our components.
const API_URL = import.meta.env.VITE_API_URL;

// Friendly warning in the browser console if the .env file is missing.
if (!API_URL) {
  console.warn(
    'VITE_API_URL is not set. Copy frontend/.env.example to frontend/.env and restart the dev server.'
  );
}

// Names of the two localStorage keys, exported so other files use the same words.
export const TOKEN_STORAGE_KEY = 'city-library-token';
export const USER_STORAGE_KEY = 'city-library-user';

// A custom browser event. api.js fires it when the saved token is no longer
// valid. AuthContext listens for it and logs the user out cleanly.
// WHY an event: api.js must not import AuthContext (that would be a circle).
// An event lets api.js "shout" without knowing who is listening.
export const AUTH_EXPIRED_EVENT = 'city-library:auth-expired';

// Create one Axios instance with our shared settings.
// Every request made with `api.get(...)`, `api.post(...)` uses these defaults.
const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000, // Give up after 15 seconds so the UI never spins forever.
});

/*
  REQUEST INTERCEPTOR
  Runs before every request leaves the browser.
  It reads the saved token from localStorage and adds an Authorization header:
      Authorization: Bearer <token>
  The backend's protect middleware looks for this header to know who we are.
*/
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/*
  RESPONSE INTERCEPTOR
  Runs after every response comes back (or fails).
  - Good response: let it pass through unchanged.
  - 401 response while a token was saved: the token is expired or invalid.
    We delete the saved session and fire AUTH_EXPIRED_EVENT so AuthContext
    clears the user. Route guards then send the visitor to the login page.
    We still reject the promise so the page that made the call can react too.
*/
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const hadToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));

    if (status === 401 && hadToken) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }

    return Promise.reject(error);
  }
);

/*
  getErrorMessage: turns any failed request into one short sentence that is
  safe to show on the screen.

  The backend always sends errors as { success: false, message: "..." },
  so we read error.response.data.message first. If the server could not be
  reached at all (no response), the backend is probably not running.
*/
export const getErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.code === 'ECONNABORTED') {
    return 'The server took too long to answer. Please try again.';
  }

  if (!error?.response) {
    return 'Cannot reach the library server. Check that the backend is running.';
  }

  return fallback;
};

export default api;
