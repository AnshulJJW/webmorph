/**
 * DATA SOURCE - the one place the app asks for data.
 *
 * Today the answer is a bundled JSON file. Nothing else in the app knows that:
 * App.jsx calls getTransactions() and getEvents(), and the widgets read what
 * they are handed through context. That is deliberate, because it is the only
 * change needed to put a real backend behind this dashboard.
 *
 * SWAPPING IN A REST API
 * The three getters below become async and fetch instead of importing:
 *
 *   export async function getTransactions(filters) {
 *     const query = new URLSearchParams(filters);
 *     const response = await fetch('/api/transactions?' + query);
 *     if (!response.ok) throw new Error('transactions: ' + response.status);
 *     return response.json();
 *   }
 *
 * Three things change with them, and nothing else:
 *   1. App.jsx loads them in an effect and holds loading / error state.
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
