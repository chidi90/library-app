import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// main.jsx is the first JavaScript file the browser runs.
// It finds the empty <div id="root"> in index.html and hands it to React,
// which then draws <App /> (and everything inside App) on the page.
// StrictMode is a React helper that warns us about common mistakes in development.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
