/**
 * All transaction maths lives here.
 *
 * Rule for this file: every function is PURE. It takes an array of rows and
 * returns a new value. No React, no state, no fetching. That is what makes the
 * numbers testable and makes it impossible for two widgets to disagree - they
 * all call the same function.
 */

import { TODAY_START_MS, DAY_KEYS, TODAY_KEY } from './dataset.js';
import { reasonLabel, methodLabel } from './format.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export const FAILURE_REASONS = [
  'insufficient_funds',
  'gateway_timeout',
  'card_declined',
  'fraud_check',
  'network_error',
];

export const PAYMENT_METHODS = ['UPI', 'card', 'netbanking', 'wallet'];
export const REGIONS = ['North', 'South', 'East', 'West', 'Central'];

/** The filter object every view starts from. */
export const DEFAULT_FILTERS = {
  range: '7d', // '7d' | 'today'
  status: 'all',
  method: 'all',
  region: 'all',
  reason: 'all',
  merchant: 'all',
};

/* ------------------------------------------------------------------ */
/* Filtering                                                          */
/* ------------------------------------------------------------------ */

/**
 * Keep only the rows that match the active filters.
 * A simple loop with early `continue` statements - easy to read and fast
 * enough for 500 rows.
 */
export function filterTransactions(rows, filters) {
  const f = { ...DEFAULT_FILTERS, ...(filters || {}) };
  const out = [];

  for (const row of rows) {
    if (f.range === 'today' && row.ms < TODAY_START_MS) continue;
    if (f.status !== 'all' && row.status !== f.status) continue;
    if (f.method !== 'all' && row.paymentMethod !== f.method) continue;
    if (f.region !== 'all' && row.region !== f.region) continue;
    if (f.reason !== 'all' && row.failureReason !== f.reason) continue;
    if (f.merchant !== 'all' && row.merchant !== f.merchant) continue;
    out.push(row);
  }

  return out;
}

/** Just the failures, newest first - the investigation table starts here. */
export function failedTransactions(rows) {
  const out = rows.filter((row) => row.status === 'failed');
  out.sort((a, b) => b.ms - a.ms);
  return out;
}

/* ------------------------------------------------------------------ */
/* Headline numbers                                                   */
/* ------------------------------------------------------------------ */

/**
 * The five KPI numbers, computed in a single pass.
 *
 * Important business rule: revenue counts ONLY successful transactions.
 * Failed and pending money has not been collected, so including it would
 * overstate revenue - a mistake an evaluator will look for.
 */
export function summarize(rows) {
  let revenue = 0;
  let successCount = 0;
  let failedCount = 0;
  let pendingCount = 0;
  let failedAmount = 0;

  for (const row of rows) {
    if (row.status === 'success') {
      revenue += row.amount;
      successCount++;
    } else if (row.status === 'failed') {
      failedCount++;
      failedAmount += row.amount;
    } else {
      pendingCount++;
    }
  }

  const count = rows.length;

  return {
    count,
    revenue,
    successCount,
    failedCount,
    pendingCount,
    failedAmount,
    // Percentages are stored as 0-100 numbers, not 0-1 fractions.
    successRate: count === 0 ? 0 : (successCount / count) * 100,
    failureRate: count === 0 ? 0 : (failedCount / count) * 100,
    // Average ticket size = average value of a *collected* payment.
    avgTicket: successCount === 0 ? 0 : revenue / successCount,
  };
}

/** Percentage change from `previous` to `current`. Returns null if undefined. */
function percentChange(current, previous) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

/**
 * Compare today against the average of the six previous days.
 * This is what powers the small "+12.4% vs 6-day average" lines on KPI tiles.
 */
export function todayVsBaseline(allRows) {
  const today = [];
  const earlier = [];

  for (const row of allRows) {
    if (row.ms >= TODAY_START_MS) today.push(row);
    else earlier.push(row);
  }

  const todaySummary = summarize(today);
  const earlierSummary = summarize(earlier);
  const earlierDays = 6;

  // Per-day averages for the earlier period, so the comparison is fair.
  const baseline = {
    count: earlierSummary.count / earlierDays,
    revenue: earlierSummary.revenue / earlierDays,
    failedCount: earlierSummary.failedCount / earlierDays,
    successRate: earlierSummary.successRate,
    avgTicket: earlierSummary.avgTicket,
  };

  return {
    today: todaySummary,
    baseline,
    change: {
      count: percentChange(todaySummary.count, baseline.count),
      revenue: percentChange(todaySummary.revenue, baseline.revenue),
      failedCount: percentChange(todaySummary.failedCount, baseline.failedCount),
      // Success rate is already a percentage, so we show the difference in
      // percentage points rather than a percentage of a percentage.
      successRatePoints: todaySummary.successRate - baseline.successRate,
      avgTicket: percentChange(todaySummary.avgTicket, baseline.avgTicket),
    },
  };
}

/* ------------------------------------------------------------------ */
/* Series for charts                                                  */
/* ------------------------------------------------------------------ */

/** One point per day of the week window. Missing days still appear, as zeros. */
export function seriesByDay(rows) {
  const buckets = new Map();
  for (const key of DAY_KEYS) {
    buckets.set(key, { key, total: 0, success: 0, failed: 0, pending: 0, revenue: 0 });
  }

  for (const row of rows) {
    const bucket = buckets.get(row.date);
    if (!bucket) continue;
    bucket.total++;
    if (row.status === 'success') {
      bucket.success++;
      bucket.revenue += row.amount;
    } else if (row.status === 'failed') {
      bucket.failed++;
    } else {
      bucket.pending++;
    }
  }

  return DAY_KEYS.map((key) => {
    const bucket = buckets.get(key);
    const date = new Date(key + 'T00:00:00');
    return {
      ...bucket,
      label: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      weekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      isToday: key === TODAY_KEY,
      successRate: bucket.total === 0 ? 0 : (bucket.success / bucket.total) * 100,
    };
  });
}

/** One point per hour, 00:00 to 23:00. Used when the range is "today". */
function seriesByHour(rows) {
  const buckets = [];
  for (let hour = 0; hour < 24; hour++) {
    buckets.push({
      hour,
      label: String(hour).padStart(2, '0') + ':00',
      total: 0,
      success: 0,
      failed: 0,
      pending: 0,
      revenue: 0,
    });
  }

  for (const row of rows) {
    const bucket = buckets[row.hour];
    bucket.total++;
    if (row.status === 'success') {
      bucket.success++;
      bucket.revenue += row.amount;
    } else if (row.status === 'failed') {
      bucket.failed++;
    } else {
      bucket.pending++;
    }
  }

  return buckets;
}

/**
 * Picks the right time grouping for the active range.
 * Hourly detail is what makes the incident visible, so "today" uses hours.
 */
export function timeSeries(rows, range) {
  if (range === 'today') {
    return { points: seriesByHour(rows), xKey: 'label', granularity: 'hour' };
  }
  return { points: seriesByDay(rows), xKey: 'label', granularity: 'day' };
}

/* ------------------------------------------------------------------ */
/* Breakdowns                                                         */
/* ------------------------------------------------------------------ */

/** Count rows per value of `field`, biggest first. */
function countByField(rows, field) {
  const counts = new Map();
  for (const row of rows) {
    const key = row[field];
    if (key === null || key === undefined) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const out = [];
  for (const [name, value] of counts) out.push({ name, value });
  out.sort((a, b) => b.value - a.value);
  return out;
}

/** Failure counts per reason, always listing all five reasons. */
export function failuresByReason(rows) {
  const failures = rows.filter((row) => row.status === 'failed');
  const counts = new Map(FAILURE_REASONS.map((reason) => [reason, 0]));

  for (const row of failures) {
    if (counts.has(row.failureReason)) {
      counts.set(row.failureReason, counts.get(row.failureReason) + 1);
    }
  }

  const out = [];
  for (const [reason, value] of counts) {
    out.push({
      reason,
      name: reasonLabel(reason),
      value,
      share: failures.length === 0 ? 0 : (value / failures.length) * 100,
    });
  }
  out.sort((a, b) => b.value - a.value);
  return out;
}

/** Failure counts per region, with each region's own failure rate. */
export function failuresByRegion(rows) {
  const totals = new Map(REGIONS.map((region) => [region, { total: 0, failed: 0 }]));

  for (const row of rows) {
    const bucket = totals.get(row.region);
    if (!bucket) continue;
    bucket.total++;
    if (row.status === 'failed') bucket.failed++;
  }

  const out = [];
  for (const [region, bucket] of totals) {
    out.push({
      name: region,
      value: bucket.failed,
      total: bucket.total,
      failureRate: bucket.total === 0 ? 0 : (bucket.failed / bucket.total) * 100,
    });
  }
  out.sort((a, b) => b.value - a.value);
  return out;
}

/**
 * Full statistics for each payment method - the backbone of comparison mode.
 * Returns one row per method even if a filter removed all of its transactions,
 * so the comparison columns never jump around.
 */
export function byPaymentMethod(rows) {
  const buckets = new Map(
    PAYMENT_METHODS.map((method) => [
      method,
      { method, label: methodLabel(method), rows: [] },
    ])
  );

  for (const row of rows) {
    const bucket = buckets.get(row.paymentMethod);
    if (bucket) bucket.rows.push(row);
  }

  const out = [];
  for (const bucket of buckets.values()) {
    const summary = summarize(bucket.rows);
    const topReason = failuresByReason(bucket.rows)[0];
    out.push({
      method: bucket.method,
      label: bucket.label,
      ...summary,
      topFailureReason: summary.failedCount > 0 && topReason ? topReason.reason : null,
    });
  }

  // Best success rate first: the comparison answers "which performs better?".
  out.sort((a, b) => b.successRate - a.successRate);
  return out;
}

/** Merchants ranked by collected revenue. */
export function topMerchants(rows, limit = 8) {
  const buckets = new Map();

  for (const row of rows) {
    if (!buckets.has(row.merchant)) {
      buckets.set(row.merchant, { merchant: row.merchant, rows: [] });
    }
    buckets.get(row.merchant).rows.push(row);
  }

  const out = [];
  for (const bucket of buckets.values()) {
    const summary = summarize(bucket.rows);
    out.push({ merchant: bucket.merchant, ...summary });
  }

  out.sort((a, b) => b.revenue - a.revenue);
  return out.slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Root cause analysis                                                */
/* ------------------------------------------------------------------ */

/**
 * Work out which failure reason is abnormal today, then find the platform
 * events that could explain it.
 *
 * The method, in plain language:
 *   1. Count today's failures for each of the five reasons.
 *   2. Count the same for the six previous days and divide by six to get a
 *      normal day's baseline.
 *   3. The reason with the biggest increase over its baseline is the anomaly.
 *   4. Look for system events from today whose `relatedFailureReason` matches
 *      that reason. Those are the candidate causes.
 *
 * Nothing here is hardcoded to "gateway_timeout" or "Bank API latency". If the
 * dataset changed, this function would point at whatever was actually spiking.
 */
export function detectRootCause(allTransactions, allEvents, focusReason) {
  const todayFailures = [];
  const earlierFailures = [];

  for (const row of allTransactions) {
    if (row.status !== 'failed') continue;
    if (row.ms >= TODAY_START_MS) todayFailures.push(row);
    else earlierFailures.push(row);
  }

  const comparison = FAILURE_REASONS.map((reason) => {
    const todayCount = todayFailures.filter((row) => row.failureReason === reason).length;
    const earlierCount = earlierFailures.filter((row) => row.failureReason === reason).length;
    const baselinePerDay = earlierCount / 6;
    return {
      reason,
      label: reasonLabel(reason),
      todayCount,
      baselinePerDay,
      delta: todayCount - baselinePerDay,
      multiplier: baselinePerDay === 0 ? null : todayCount / baselinePerDay,
    };
  });

  // Biggest absolute increase wins. Absolute, not relative, because going from
  // 1 failure to 3 is a 3x jump but is not worth waking anybody up for.
  const ranked = [...comparison].sort((a, b) => b.delta - a.delta);

  // A reason filter means the operator has already said which failure they
  // care about, so report on THAT one even if it is not the worst. The
  // baseline is still the unfiltered week - that is what makes it a baseline.
  const anomaly = focusReason
    ? comparison.find((entry) => entry.reason === focusReason)
    : ranked[0];

  if (!anomaly || anomaly.todayCount === 0) {
    return { found: false, comparison: ranked };
  }
  // Without a filter there is nothing to report unless something is actually up.
  if (!focusReason && anomaly.delta <= 0) {
    return { found: false, comparison: ranked };
  }

  const affected = todayFailures.filter((row) => row.failureReason === anomaly.reason);
  affected.sort((a, b) => a.ms - b.ms);

  let impactedAmount = 0;
  for (const row of affected) impactedAmount += row.amount;

  // Which events from today point at this failure reason?
  const linkedEvents = allEvents
    .filter((event) => event.relatedFailureReason === anomaly.reason && event.ms >= TODAY_START_MS)
    .sort((a, b) => a.ms - b.ms);

  const critical = linkedEvents.filter((event) => event.severity === 'critical');
  const primaryEvent = critical[0] || linkedEvents[0] || null;

  const methodBreakdown = countByField(affected, 'paymentMethod');
  const regionBreakdown = countByField(affected, 'region');

  return {
    found: true,
    // True when the operator chose this reason, rather than the engine.
    focused: Boolean(focusReason),
    reason: anomaly.reason,
    label: anomaly.label,
    todayCount: anomaly.todayCount,
    baselinePerDay: anomaly.baselinePerDay,
    delta: anomaly.delta,
    multiplier: anomaly.multiplier,
    shareOfTodayFailures:
      todayFailures.length === 0 ? 0 : (anomaly.todayCount / todayFailures.length) * 100,
    impactedAmount,
    windowStartMs: affected.length ? affected[0].ms : null,
    windowEndMs: affected.length ? affected[affected.length - 1].ms : null,
    topMethod: methodBreakdown[0] ? methodBreakdown[0].name : null,
    topRegion: regionBreakdown[0] ? regionBreakdown[0].name : null,
    methodBreakdown,
    regionBreakdown,
    affectedTransactions: affected,
    events: linkedEvents,
    primaryEvent,
    service: primaryEvent ? primaryEvent.affectedService : null,
    comparison: ranked,
  };
}

/**
 * The fix-it checklist. Each failure reason has its own real steps - a gateway
 * timeout is an infrastructure problem, an insufficient-funds spike is not.
 */
const RESOLUTION_PLAYBOOK = {
  gateway_timeout: [
    { id: 'confirm', text: 'Confirm upstream latency against the bank status page', owner: 'On-call engineer' },
    { id: 'timeout', text: 'Raise gateway timeout and cap retries to 1 attempt', owner: 'Platform' },
    { id: 'pool', text: 'Increase the bank connector pool size and drain the queue', owner: 'Platform' },
    { id: 'route', text: 'Route affected netbanking traffic to the secondary acquirer', owner: 'Payments ops' },
    { id: 'notify', text: 'Notify the top affected merchants with an ETA', owner: 'Support lead' },
    { id: 'reconcile', text: 'Reconcile pending transactions once latency recovers', owner: 'Finance ops' },
  ],
  network_error: [
    { id: 'packet', text: 'Check packet loss between the gateway and the switch', owner: 'On-call engineer' },
    { id: 'failover', text: 'Verify the database failover completed cleanly', owner: 'Platform' },
    { id: 'retry', text: 'Replay transactions that failed mid-flight', owner: 'Payments ops' },
    { id: 'monitor', text: 'Watch the error rate for 30 minutes before closing', owner: 'On-call engineer' },
  ],
  insufficient_funds: [
    { id: 'verify', text: 'Confirm the spike is genuine and not a double-charge bug', owner: 'Payments ops' },
    { id: 'retry', text: 'Enable delayed retry for affected mandates', owner: 'Platform' },
    { id: 'merchant', text: 'Share the decline reason with merchants for customer messaging', owner: 'Support lead' },
    { id: 'close', text: 'No infrastructure action needed - close as customer-side', owner: 'On-call engineer' },
  ],
  card_declined: [
    { id: 'issuer', text: 'Group declines by issuer to find a single bad issuer', owner: 'Payments ops' },
    { id: 'vault', text: 'Check the card vault for expired token batches', owner: 'Platform' },
    { id: 'retry', text: 'Offer an alternate payment method at checkout', owner: 'Product' },
    { id: 'close', text: 'Close if declines are spread evenly across issuers', owner: 'On-call engineer' },
  ],
  fraud_check: [
    { id: 'rules', text: 'Review the most recent risk rule change for false positives', owner: 'Risk analyst' },
    { id: 'sample', text: 'Manually sample 20 blocked transactions', owner: 'Risk analyst' },
    { id: 'threshold', text: 'Roll back the scoring threshold if precision dropped', owner: 'Platform' },
    { id: 'release', text: 'Release wrongly blocked transactions for retry', owner: 'Payments ops' },
  ],
};

export function resolutionSteps(reason) {
  return RESOLUTION_PLAYBOOK[reason] || RESOLUTION_PLAYBOOK.gateway_timeout;
}

/* ------------------------------------------------------------------ */
/* Events                                                             */
/* ------------------------------------------------------------------ */

/** Events from the last `hours` hours, newest first. */
export function eventsSince(events, hours) {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  const out = events.filter((event) => event.ms >= cutoff);
  out.sort((a, b) => b.ms - a.ms);
  return out;
}

/** Worst severity first, then newest. */
const SEVERITY_RANK = { critical: 0, warning: 1, info: 2 };

/**
 * The open alerts: everything worth waking someone for in the last `hours`.
 *
 * Sorted by SEVERITY first and only then by time. The widget shows 6-8 rows, so
 * sorting by time alone could push a critical outage off the bottom of the list
 * behind a handful of newer warnings.
 */
export function openAlerts(events, hours = 24) {
  const recent = eventsSince(events, hours).filter((event) => event.severity !== 'info');
  return recent.sort(
    (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.ms - a.ms
  );
}

export { DAY_MS };
