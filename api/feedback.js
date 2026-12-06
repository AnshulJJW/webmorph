/**
 * POST /api/feedback - "was this layout helpful?"
 *
 * A Vercel serverless function, same shape as api/data.js. The body is
 * { intent, helpful, timestamp }; a good one gets { ok: true }, a bad one a
 * 400 saying which field is wrong.
 *
 * There is no store behind it. The vote goes to the function log, which is
 * where a first version of this would send it anyway, before anyone decides
 * what table it belongs in. Keeping that honest matters more than pretending
 * to persist: the browser still saves the answer to localStorage, and that is
 * what the UI reads back.
 */

const MAX_INTENT = 200;

/**
 * Vercel parses a JSON body, but only when the client sent the Content-Type.
 * A curl without one arrives as a string, so accept that rather than 400 on
 * what is really a well-formed request.
 */
function readBody(body) {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return null;
    }
  }
  return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
}

/** Epoch milliseconds, or any date string Date.parse understands. */
function toMillis(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

export default function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  const body = readBody(request.body);
  if (!body) {
    return response.status(400).json({ error: 'Expected a JSON object body' });
  }

  const { intent, helpful, timestamp } = body;

  if (typeof intent !== 'string' || intent.trim() === '') {
    return response.status(400).json({ error: 'intent must be a non-empty string' });
  }
  if (intent.length > MAX_INTENT) {
    return response
      .status(400)
      .json({ error: 'intent must be at most ' + MAX_INTENT + ' characters' });
  }
  if (typeof helpful !== 'boolean') {
    return response.status(400).json({ error: 'helpful must be true or false' });
  }

  const at = toMillis(timestamp);
  if (at === null) {
    return response
      .status(400)
      .json({ error: 'timestamp must be epoch milliseconds or a date string' });
  }

  console.log('[feedback]', JSON.stringify({ intent: intent.trim(), helpful, at }));

  // A vote is never cached.
  response.setHeader('Cache-Control', 'no-store');
  return response.status(200).json({ ok: true });
}
