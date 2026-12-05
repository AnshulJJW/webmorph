/**
 * Loads the mock dataset and makes it usable by the rest of the app.
 *
 * Two jobs:
 *  1. Import the JSON files (Vite turns a JSON import into a plain array).
 *  2. Re-base every timestamp onto the real calendar and attach a few derived
 *     fields that the maths in metrics.js relies on.
 *
 * WHY RE-BASE?
 * The JSON was generated on one particular day. If the timestamps were left
 * alone, "today" would drift into the past and the whole 7-day story would
 * break a day after generation. meta.datasetToday records the day the data was
 * generated for, so we shift every timestamp by the whole number of days
 * between that date and the real today. Only the dates move - no count, amount
 * or status is ever altered.
 *
 * DERIVED FIELDS added to every row:
 *   ms    - epoch milliseconds, cheap to compare and sort
 *   date  - "2026-12-04", the local calendar day, used to bucket by day
 *   hour  - 0-23 local hour, used to bucket by hour
 */

import { remotePayload } from '../data/remote';
import bundledTransactions from '../data/transactions.json';
import bundledEvents from '../data/systemEvents.json';
import bundledMeta from '../data/meta.json';

/**
 * Whichever source won. main.jsx settles this before App is imported, so by
 * the time this module runs the answer is fixed: the API payload if the fetch
 * succeeded, the copy bundled at build time if it did not. Everything below
 * treats the two identically - same shape, same re-basing, same derived
 * fields - so no other file has to know which one it got.
 */
const remote = remotePayload();
const transactionsRaw = remote ? remote.transactions : bundledTransactions;
const eventsRaw = remote ? remote.systemEvents : bundledEvents;
const meta = remote ? remote.meta : bundledMeta;

const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-12-04" for a Date, in local time (not UTC - that would shift days). */
function dateKey(date) {
  return (
    date.getFullYear() +
    '-' +
    String(date.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(date.getDate()).padStart(2, '0')
  );
}

const now = new Date();
const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

/** Midnight today in milliseconds. "Is this row from today?" is `ms >= this`. */
export const TODAY_START_MS = startOfToday.getTime();

/** Today's date key, e.g. "2026-12-04". */
export const TODAY_KEY = dateKey(startOfToday);

/**
 * The seven day keys of the window, oldest first. Charts map over this array so
 * that a day with zero transactions still appears on the axis.
 */
export const DAY_KEYS = (() => {
  const keys = [];
  for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
    keys.push(dateKey(new Date(TODAY_START_MS - daysAgo * DAY_MS)));
  }
  return keys;
})();

/** How many milliseconds to add to every timestamp in the JSON files. */
function shiftMs() {
  const [year, month, day] = meta.datasetToday.split('-').map(Number);
  return TODAY_START_MS - new Date(year, month - 1, day).getTime();
}

/** Apply the shift and attach the derived fields. */
function rebase(rows) {
  const shift = shiftMs();
  const nowMs = now.getTime();
  const out = [];

  for (let i = 0; i < rows.length; i++) {
    let ms = Date.parse(rows[i].timestamp) + shift;

    // A row can land in the future when the app is opened earlier in the day
    // than the data was generated. Pull it back so nothing is dated ahead of
    // the clock; the index spreads the pulled-back rows out instead of stacking
    // them all on the same minute.
    //
    // The floor matters: without it, the 90-minute spread reaches back past
    // midnight before 01:29, which moves today's rows into YESTERDAY. That
    // empties today, inflates the 6-day baseline, and detectRootCause stops
    // finding the incident - the whole investigation has nothing to explain.
    if (ms > nowMs) ms = Math.max(TODAY_START_MS, nowMs - (i % 90) * 60 * 1000);

    const date = new Date(ms);
    out.push({
      ...rows[i],
      timestamp: date.toISOString(),
      ms,
      date: dateKey(date),
      hour: date.getHours(),
    });
  }

  out.sort((a, b) => a.ms - b.ms);
  return out;
}

export const transactions = rebase(transactionsRaw);
export const systemEvents = rebase(eventsRaw);
export const datasetMeta = meta;
