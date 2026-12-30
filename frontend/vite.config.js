import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Vite is the tool that runs our React app during development and builds it
// for production. The plugins list tells Vite two things:
//   1. react      -> understand JSX files (React components).
//   2. tailwindcss -> read our Tailwind classes in index.css and turn them
//                    into real CSS.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
