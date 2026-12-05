/**
 * ENTITY EXTRACTION
 *
 * The intent engine answers "what kind of screen?". This file answers the
 * second half of the same sentence: "about which data?".
 *
 * "failed UPI payments in West today" is one request, but it carries two
 * different kinds of instruction:
 *   - the task           -> investigate failures   (src/engine/intent.js)
 *   - the scope          -> method UPI, region West, range today   (here)
 *
 * So the app does not just swap layouts, it also sets real application state.
 * The operator types one sentence and lands on the right screen looking at the
 * right slice, with no clicking.
 *
 * Like the intent engine this is plain rules - no model, no API. It never
 * imports JSON or React, so it runs in Node under `npm run check`. Merchant
 * names are passed in by the caller for the same reason.
 */

/** Lower-case, strip punctuation, collapse spaces. Shared with intent.js. */
export function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Each table maps a filter value to the phrases that mean it.
 *
 * Order matters inside a list: the LONGEST phrase is checked first, so
 * "credit card" is found before the bare "card" and "net banking" before
 * "bank". Each table is checked independently, so one sentence can set
 * several filters at once.
 */

const METHOD_TERMS = [
  ['UPI', ['upi', 'u p i']],
  ['netbanking', ['net banking', 'netbanking', 'internet banking', 'net bank']],
  ['wallet', ['wallet', 'wallets', 'paytm', 'mobile wallet']],
  ['card', ['credit card', 'debit card', 'card', 'cards']],
];

const REGION_TERMS = [
  ['North', ['north', 'northern']],
  ['South', ['south', 'southern']],
  ['East', ['east', 'eastern']],
  ['West', ['west', 'western']],
  ['Central', ['central', 'centre', 'center']],
];

const REASON_TERMS = [
  ['insufficient_funds', ['insufficient funds', 'insufficient', 'low balance', 'no funds', 'no balance']],
  ['gateway_timeout', ['gateway timeout', 'timeout', 'timed out', 'time out', 'timing out']],
  ['card_declined', ['card declined', 'declined', 'decline', 'rejected by bank']],
  ['fraud_check', ['fraud check', 'fraud', 'risk check', 'suspicious']],
  ['network_error', ['network error', 'network issue', 'network']],
];

// 'today' narrows to the current day; everything else here means the full week.
const RANGE_TERMS = [
  ['today', ['today', 'right now', 'past hour', 'last hour', 'so far today']],
  ['7d', ['this week', 'last week', 'past week', '7 days', 'seven days', 'last 7 days', 'weekly', 'this month']],
];

/** Readable chip text for a value the operator never typed in this form. */
const REASON_LABELS = {
  insufficient_funds: 'Insufficient funds',
  gateway_timeout: 'Gateway timeout',
  card_declined: 'Card declined',
  fraud_check: 'Fraud check',
  network_error: 'Network error',
};

const RANGE_LABELS = { today: 'Today', '7d': 'Last 7 days' };

/**
 * Find the first value in `table` whose phrase appears in the text.
 *
 * Phrases containing a space are a substring test. Single words must match a
 * whole word, so "card" does not fire on "discard" and "east" does not fire on
 * "feast".
 */
function findTerm(table, text, words) {
  for (let i = 0; i < table.length; i++) {
    const value = table[i][0];
    const phrases = table[i][1];

    for (let j = 0; j < phrases.length; j++) {
      const phrase = phrases[j];
      if (phrase.includes(' ')) {
        if (text.includes(phrase)) return { value, term: phrase };
      } else if (words.indexOf(phrase) !== -1 || words.indexOf(phrase + 's') !== -1) {
        // Plain plural only. A prefix rule would be too eager here: "card"
        // would then fire on "cardinal" and "east" on "easter".
        return { value, term: phrase };
      }
    }
  }
  return null;
}

/** Longest merchant name mentioned in the text, or null. */
function findMerchant(merchants, text) {
  let best = null;

  for (let i = 0; i < merchants.length; i++) {
    const name = merchants[i];
    const needle = normalize(name);
    // Short names would fire on ordinary words, so require a real phrase.
    if (needle.length < 4) continue;
    if (!text.includes(needle)) continue;
    if (!best || needle.length > normalize(best).length) best = name;
  }

  return best;
}

/**
 * Pull filter values out of a sentence.
 *
 * @param {string} rawText what the operator typed
 * @param {string[]} merchants merchant names from the data, for name matching
 * @returns {{ filters: object, matched: Array<{key,value,label}> }}
 *          `filters` is ready to spread over the active filter object;
 *          `matched` drives the chips and the Why panel.
 */
export function extractEntities(rawText, merchants) {
  const text = normalize(rawText);
  const words = text.length ? text.split(' ') : [];
  const filters = {};
  const matched = [];

  function take(key, value, label) {
    filters[key] = value;
    matched.push({ key, value, label });
  }

  const method = findTerm(METHOD_TERMS, text, words);
  if (method) take('method', method.value, method.value === 'UPI' ? 'UPI' : capitalise(method.value));

  const region = findTerm(REGION_TERMS, text, words);
  if (region) take('region', region.value, region.value);

  const reason = findTerm(REASON_TERMS, text, words);
  if (reason) take('reason', reason.value, REASON_LABELS[reason.value]);

  const range = findTerm(RANGE_TERMS, text, words);
  if (range) take('range', range.value, RANGE_LABELS[range.value]);

  const merchant = findMerchant(merchants || [], text);
  if (merchant) take('merchant', merchant, merchant);

  return { filters, matched };
}

function capitalise(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}
