/**
 * DATA SOURCE - the one place the app asks for data.
 *
 * The rows come from GET /api/data, a serverless function in /api that reads
 * the generated dataset and returns it as one payload. If that call fails,
 * the copy bundled at build time is used instead. src/data/remote.js does
 * the fetching and the choosing; src/utils/dataset.js re-bases whichever one
 * it got. Nothing past this file knows or cares which it was.
 *
 * The getters are synchronous because the fetch happens once, in main.jsx,
 * before React renders - so there is no loading state to thread through
 * seventeen widgets.
 *
 * GOING FURTHER: A REAL QUERY API
 * Right now the function hands over the whole 7-day window and the browser
 * filters it. A production store would not. Those getters would take the
 * filters and let the server answer:
 *
 *   export async function getTransactions(filters) {
 *     const query = new URLSearchParams(filters);
 *     const response = await fetch('/api/transactions?' + query);
 *     if (!response.ok) throw new Error('transactions: ' + response.status);
 *     return response.json();
 *   }
 *
 * Three things change with them, and nothing else:
 *   1. App.jsx loads them in an effect and holds loading / error state,
 *      because the answer now changes every time a filter moves.
 *   2. The server does the filtering and paging, so the whole week no longer
 *      has to sit in the browser - filterTransactions() becomes the query.
 *   3. src/utils/dataset.js stops re-basing timestamps, because real rows
 *      already carry real dates. Keep the `ms`, `date` and `hour` fields,
 *      though - every chart in the app buckets on them.
 *
 * The maths in utils/metrics.js and the two engines need no change at all:
 * they take plain arrays and return plain data, and never fetch anything.
 */

import { transactions, systemEvents, datasetMeta } from '../utils/dataset';
import { dataOrigin } from './remote';
import { openAlerts } from '../utils/metrics';

/** Every transaction in the 7-day window, oldest first. */
export function getTransactions() {
  return transactions;
}

/** Every platform event in the same window, oldest first. */
export function getEvents() {
  return systemEvents;
}

/** The open alerts: critical and warning events from the last `hours`. */
export function getAlerts(hours = 24) {
  return openAlerts(systemEvents, hours);
}

/** Row counts, currency and the incident window - used in the footer. */
export function getMeta() {
  return datasetMeta;
}

/** 'api' or 'bundle' - so the footer can say where these rows came from. */
export function getDataOrigin() {
  return dataOrigin();
}
