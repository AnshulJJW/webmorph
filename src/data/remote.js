/**
 * Fetches the dataset from /api/data, and gives up quickly if it cannot.
 *
 * THE SHAPE OF THIS
 * `loadRemote()` runs once, in src/main.jsx, BEFORE React is asked to render.
 * By the time any component or any module in src/utils/ is imported, the
 * answer is already here. That is the whole reason the app has no loading
 * spinners and no async widgets: the question "where did the rows come from"
 * is settled before the first render, so every module below this one stays
 * plain and synchronous.
 *
 * WHY THERE IS A FALLBACK
 * The same dataset is also bundled at build time. If the API is slow, down,
 * or simply not running - which is the case under `vite preview`, or on any
 * host that does not execute the /api folder - the app renders the bundled
 * copy instead of a blank page. A demo should not be killed by a cold start
 * or by conference wifi.
 *
 * So: a real backend when there is one, and a dashboard that still works when
 * there is not.
 */

const ENDPOINT = '/api/data';

/**
 * How long to wait before deciding the API is not coming. Short on purpose -
 * this sits in front of the first paint, so the cost of being wrong is a
 * delay the user sees. The fallback is already in memory.
 */
const TIMEOUT_MS = 2500;

let payload = null;
let origin = 'bundle';

/** Reject a response that parsed but is not the payload we asked for. */
function isWellFormed(body) {
  return (
    body !== null &&
    typeof body === 'object' &&
    Array.isArray(body.transactions) &&
    Array.isArray(body.systemEvents) &&
    body.meta !== null &&
    typeof body.meta === 'object' &&
    typeof body.meta.datasetToday === 'string'
  );
}

/**
 * Try the API once. Always resolves - a failure is a fallback, not an error,
 * so nothing upstream has to handle it.
 */
export async function loadRemote() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(ENDPOINT, { signal: controller.signal });
    if (!response.ok) throw new Error(ENDPOINT + ' responded ' + response.status);

    const body = await response.json();
    // A host that serves index.html for unknown paths would hand us the page
    // instead of the data, so check the shape rather than trusting the 200.
    if (!isWellFormed(body)) throw new Error(ENDPOINT + ' returned an unexpected shape');

    payload = body;
    origin = 'api';
  } catch (error) {
    origin = 'bundle';
    // Deliberately info, not error: this is a supported path, not a fault.
    console.info('[webmorph] using the bundled dataset -', error.message);
  } finally {
    clearTimeout(timer);
  }
}

/** The fetched payload, or null when the bundled copy is in use. */
export function remotePayload() {
  return payload;
}

/** 'api' or 'bundle' - which source the rows on screen actually came from. */
export function dataOrigin() {
  return origin;
}
