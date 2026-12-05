import React from 'react';
import { createRoot } from 'react-dom/client';
import { loadRemote } from './data/remote';
import './styles/index.css';

/**
 * Entry point. Vite loads this from index.html, it finds the single <div
 * id="root"> on the page and asks React to render the app inside it.
 *
 * WHY App IS IMPORTED DYNAMICALLY
 * The order here is load-then-import, and it has to be. src/utils/dataset.js
 * reads the fetched payload once, at module scope, and App pulls that module
 * in through its own imports. A static `import App from './App'` would run
 * dataset.js before loadRemote() had an answer, so the API response would
 * arrive too late to be used and the app would always show the bundled copy.
 *
 * Awaiting the fetch first, then importing App, means every module below this
 * one can stay synchronous - no loading state, no async widgets, no spinner.
 * The cost is one network round trip before the first paint, bounded by the
 * timeout in data/remote.js.
 *
 * StrictMode is a development-only wrapper that deliberately runs some code
 * twice to surface accidental side effects. It disappears in the build.
 */
async function start() {
  await loadRemote();

  const { default: App } = await import('./App');

  createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

start();
