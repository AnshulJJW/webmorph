/**
 * GET /api/data - the dataset the dashboard renders.
 *
 * A Vercel serverless function. There is no database behind it: it reads the
 * three generated JSON files and returns them as one payload, which is what
 * a thin read API over a real payments store would look like from the
 * browser's side.
 *
 * WHY createRequire AND NOT `import ... with { type: 'json' }`
 * package.json sets "type": "module", so this file is ESM, and JSON imports
 * in ESM need import attributes that depend on the Node version the platform
 * happens to run. `createRequire` loads JSON on every Node since 12, and
 * Vercel's dependency tracer follows a literal require() when it decides
 * which files to ship with the function. One less thing to be wrong at
 * deploy time.
 *
 * The browser never depends on this succeeding - src/data/remote.js falls
 * back to the copy bundled at build time. See that file for the other half.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// Read once, at cold start, not per request.
const transactions = require('../src/data/transactions.json');
const systemEvents = require('../src/data/systemEvents.json');
const meta = require('../src/data/meta.json');

export default function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  // The dataset only changes when it is regenerated and redeployed, so let the
  // edge cache hold it. Nothing here is per-user.
  response.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

  return response.status(200).json({ transactions, systemEvents, meta });
}
