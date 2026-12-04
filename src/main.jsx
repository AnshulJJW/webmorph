import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/index.css';

/**
 * Entry point. Vite loads this from index.html, it finds the single <div
 * id="root"> on the page and asks React to render the app inside it.
 *
 * StrictMode is a development-only wrapper that deliberately runs some code
 * twice to surface accidental side effects. It disappears in the build.
 */
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
