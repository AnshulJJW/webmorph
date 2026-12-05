/**
 * WebMorph mock data generator.
 *
 * Run with:  npm run generate:data
 *
 * This script writes three files into src/data/:
 *   transactions.json  - ~540 payment transactions across 7 days
 *   systemEvents.json  - 100 platform events across the same 7 days
 *   meta.json          - which calendar day the dataset treats as "today"
 *
 * Why a script instead of typing JSON by hand?
 * Because the numbers in the dashboard must agree with each other. The KPIs,
 * the charts and the root-cause explanation are all computed from these files
 * at runtime, so the only way to get a believable story is to generate the
 * story into the data once, here.
 *
 * THE STORYLINE
 * Today, between 09:20 and 13:10, an upstream bank API slowed down. While that
 * was happening, gateway_timeout failures jumped roughly tenfold versus the
 * six previous days. The matching platform events are titled "Bank API
 * latency". Nothing in the UI hardcodes those numbers - the app rediscovers
 * the spike by comparing today against the earlier days.
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(HERE, '../src/data');

/* ------------------------------------------------------------------ */
/* Seeded random numbers                                              */
/* ------------------------------------------------------------------ */

/**
 * mulberry32: a tiny seeded pseudo-random generator.
 * Using a seed means re-running this script produces the exact same dataset,
 * so the documentation and the demo script never go out of date.
 */
function makeRandom(seed) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = makeRandom(20260204);

/** Random integer from min to max, both inclusive. */
function randInt(min, max) {
  return Math.floor(rand() * (max - min + 1)) + min;
}

/**
 * Pick one key from an object of { value: weight } pairs.
 * Heavier weights are picked more often. This is how we give UPI more
 * transactions than wallet without writing any special cases.
 */
function weightedPick(weights) {
  const entries = Object.entries(weights);
  let total = 0;
  for (const [, weight] of entries) total += weight;

  let roll = rand() * total;
  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][0];
}

/** A short unique-looking id, e.g. txn_8f2c91a40b7e */
const usedIds = new Set();
function makeId(prefix) {
  let id;
  do {
    let hex = '';
    for (let i = 0; i < 12; i++) hex += '0123456789abcdef'[randInt(0, 15)];
    id = prefix + '_' + hex;
  } while (usedIds.has(id));
  usedIds.add(id);
  return id;
}

/* ------------------------------------------------------------------ */
/* Domain vocabulary                                                  */
/* ------------------------------------------------------------------ */

const PAYMENT_METHOD_WEIGHTS = { UPI: 46, card: 29, netbanking: 15, wallet: 10 };
const REGION_WEIGHTS = { North: 24, West: 26, South: 25, East: 14, Central: 11 };

const MERCHANT_WEIGHTS = {
  'Zentra Retail': 18,
  'Nimbus Travel': 14,
  'Orbit Mobility': 13,
  'Saffron Eats': 12,
  'Lumen Learning': 10,
  'Vayu Energy': 9,
  'PixelForge Games': 8,
  'Hartwell Pharmacy': 7,
  'Kettle & Crumb': 5,
  'Trailhead Outdoors': 4,
};

/** Normal, boring day: this is the mix of failure reasons we expect. */
const BASELINE_REASON_WEIGHTS = {
  insufficient_funds: 32,
  card_declined: 24,
  network_error: 18,
  gateway_timeout: 13,
  fraud_check: 13,
};

/** During the incident, almost everything that fails is a gateway timeout. */
const INCIDENT_REASON_WEIGHTS = {
  gateway_timeout: 78,
  network_error: 10,
  insufficient_funds: 6,
  card_declined: 4,
  fraud_check: 2,
};

/**
 * Typical ticket size depends on how people pay.
 *
 * The upper bounds are deliberately not enormous. With a long tail, one
 * ₹60,000 netbanking payment moves a single day's average ticket by hundreds
 * of rupees, so the KPI swung between days for no reason anyone could explain.
 * A tighter range keeps the average stable enough that a real change in it
 * means something.
 */
const AMOUNT_RANGE = {
  UPI: [40, 3200],
  card: [250, 11000],
  netbanking: [900, 26000],
  wallet: [25, 1500],
};

/**
 * How busy each hour of the day is (index = hour).
 * Mornings and evenings are the two peaks, nights are quiet.
 */
const HOUR_WEIGHTS = [
  1, 1, 1, 1, 1, 2, 4, 7, 10, 13, 16, 17, 15, 14, 12, 12, 13, 15, 17, 18, 16, 12, 7, 3,
];

/**
 * How busy each day of the week is, relative to an ordinary weekday
 * (index = JavaScript day number, 0 = Sunday).
 *
 * Real payment traffic is not flat: Saturday and Sunday are noticeably quieter
 * and Friday is the busiest. Without this every bar in the 7-day chart came out
 * the same height, which looked generated rather than observed.
 */
const WEEKDAY_VOLUME = [0.72, 1.0, 1.04, 1.02, 1.08, 1.14, 0.78];

/** Transactions on an ordinary weekday, before the weekday and noise factors. */
const BASE_PER_DAY = 72;

/**
 * How many transactions to generate for a day, with a little random noise so
 * no two days are identical.
 *
 * Note: the weekday comes from the day the script RAN. src/utils/dataset.js
 * later shifts every timestamp by whole days, so the shape stays but it may
 * land on a different weekday - acceptable for a demo dataset.
 */
function volumeFor(daysAgo) {
  const day = new Date(DATASET_TODAY);
  day.setDate(day.getDate() - daysAgo);
  const noise = 0.9 + rand() * 0.2; // +/- 10%
  return Math.round(BASE_PER_DAY * WEEKDAY_VOLUME[day.getDay()] * noise);
}

/* ------------------------------------------------------------------ */
/* Dates                                                              */
/* ------------------------------------------------------------------ */

const NOW = new Date();
// "Today" for the dataset = the day this script ran.
const DATASET_TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());

/** Build an ISO timestamp for (daysAgo, hour, minute, second). */
function timestamp(daysAgo, hour, minute, second) {
  const d = new Date(DATASET_TODAY);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, second, 0);
  return d.toISOString();
}

/** A random business-hours timestamp on the given day. */
function randomTimestamp(daysAgo) {
  const weights = {};
  for (let h = 0; h < 24; h++) weights[h] = HOUR_WEIGHTS[h];
  const hour = Number(weightedPick(weights));
  return timestamp(daysAgo, hour, randInt(0, 59), randInt(0, 59));
}

/** A timestamp inside today's incident window (09:20 - 13:10). */
function incidentTimestamp() {
  const minutesFromStart = randInt(0, 230); // 230 minutes = 3h50m
  const hour = 9 + Math.floor((20 + minutesFromStart) / 60);
  const minute = (20 + minutesFromStart) % 60;
  return timestamp(0, hour, minute, randInt(0, 59));
}

/* ------------------------------------------------------------------ */
/* Transactions                                                       */
/* ------------------------------------------------------------------ */

/**
 * Build one transaction.
 * `incident` switches the failure probability and the reason mix, and biases
 * the payment method towards the channels that actually talk to the bank API.
 */
function makeTransaction({ daysAgo, incident }) {
  // The bank API sits behind UPI and netbanking, and the affected provider
  // nodes serve the western region, so the incident is concentrated there.
  const method = incident
    ? weightedPick({ UPI: 58, netbanking: 20, card: 18, wallet: 4 })
    : weightedPick(PAYMENT_METHOD_WEIGHTS);

  const region = incident
    ? weightedPick({ West: 46, North: 20, South: 18, East: 9, Central: 7 })
    : weightedPick(REGION_WEIGHTS);

  const [minAmount, maxAmount] = AMOUNT_RANGE[method];
  // Log-uniform: real payment amounts spread across orders of magnitude, not
  // evenly across a range. It also keeps a day's AVERAGE ticket stable - a
  // long linear tail let one big payment swing a whole day's KPI.
  const amount =
    Math.round(minAmount * Math.pow(maxAmount / minAmount, rand()) * 100) / 100;

  // Decide the outcome.
  const roll = rand();
  const failureChance = incident ? 0.45 : 0.105;
  const pendingChance = incident ? 0.08 : 0.025;

  let status = 'success';
  let failureReason = null;

  if (roll < failureChance) {
    status = 'failed';
    failureReason = weightedPick(incident ? INCIDENT_REASON_WEIGHTS : BASELINE_REASON_WEIGHTS);
  } else if (roll < failureChance + pendingChance) {
    status = 'pending';
  }

  return {
    id: makeId('txn'),
    timestamp: incident ? incidentTimestamp() : randomTimestamp(daysAgo),
    amount,
    status,
    failureReason,
    paymentMethod: method,
    region,
    merchant: weightedPick(MERCHANT_WEIGHTS),
  };
}

function buildTransactions() {
  const rows = [];

  // Days 6 down to 1: ordinary days, busier midweek than at the weekend.
  for (let daysAgo = 6; daysAgo >= 1; daysAgo--) {
    const count = volumeFor(daysAgo);
    for (let i = 0; i < count; i++) {
      rows.push(makeTransaction({ daysAgo, incident: false }));
    }
  }

  // Today: an ordinary day's worth, plus the incident window on top.
  const todayCount = volumeFor(0);
  for (let i = 0; i < todayCount; i++) {
    rows.push(makeTransaction({ daysAgo: 0, incident: false }));
  }
  for (let i = 0; i < 70; i++) {
    rows.push(makeTransaction({ daysAgo: 0, incident: true }));
  }

  // Today's ordinary transactions must not be in the future.
  const nowIso = NOW.toISOString();
  for (const row of rows) {
    if (row.timestamp > nowIso) {
      row.timestamp = timestamp(0, NOW.getHours(), randInt(0, Math.max(0, NOW.getMinutes())), 0);
    }
  }

  rows.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return rows;
}

/* ------------------------------------------------------------------ */
/* System events                                                      */
/* ------------------------------------------------------------------ */

const SERVICES = [
  'payment-gateway',
  'bank-api-connector',
  'upi-switch',
  'card-vault',
  'risk-engine',
  'ledger-service',
  'notification-service',
  'merchant-portal',
];

/**
 * Routine event templates. `related` links an event to the failure reason it
 * can plausibly cause - that link is what the Root Cause widget follows.
 */
const EVENT_TEMPLATES = [
  { type: 'deploy', sev: 'info', related: null, title: 'Service deploy', text: 'Rolling deploy of {service} completed ({build}).' },
  { type: 'deploy', sev: 'warning', related: null, title: 'Deploy rolled back', text: 'Deploy {build} of {service} rolled back after failing health checks.' },
  { type: 'config_change', sev: 'info', related: null, title: 'Configuration change', text: 'Timeout and retry settings updated on {service}.' },
  { type: 'config_change', sev: 'warning', related: 'fraud_check', title: 'Risk rules updated', text: 'Fraud scoring thresholds tightened on {service}.' },
  { type: 'scaling_event', sev: 'info', related: null, title: 'Autoscaling', text: '{service} scaled to {n} instances on queue depth.' },
  { type: 'latency_spike', sev: 'warning', related: 'gateway_timeout', title: 'Latency spike', text: 'p95 latency on {service} rose to {ms}ms for a few minutes.' },
  { type: 'rate_limit', sev: 'warning', related: 'gateway_timeout', title: 'Rate limit reached', text: 'Upstream rate limit reached on {service}; requests queued.' },
  { type: 'db_failover', sev: 'critical', related: 'network_error', title: 'Database failover', text: 'Primary database for {service} failed over to the standby node.' },
  { type: 'cache_flush', sev: 'info', related: null, title: 'Cache flush', text: 'Local cache cleared on {service} during maintenance.' },
  { type: 'certificate_renewal', sev: 'info', related: null, title: 'Certificate renewed', text: 'TLS certificate renewed for {service}.' },
  { type: 'maintenance', sev: 'info', related: null, title: 'Maintenance window', text: 'Scheduled maintenance on {service} finished without impact.' },
  { type: 'network_error', sev: 'warning', related: 'network_error', title: 'Packet loss', text: 'Packet loss of {pct}% observed between {service} and the switch.' },
  { type: 'alert_resolved', sev: 'info', related: null, title: 'Alert resolved', text: 'Open alert on {service} cleared automatically.' },
];

const BUILDS = ['b-4417', 'b-4420', 'b-4431', 'b-4448', 'b-4452', 'b-4466'];

function makeRoutineEvent(daysAgo) {
  const template = EVENT_TEMPLATES[randInt(0, EVENT_TEMPLATES.length - 1)];
  const service = SERVICES[randInt(0, SERVICES.length - 1)];

  const description = template.text
    .replace('{service}', service)
    .replace('{build}', BUILDS[randInt(0, BUILDS.length - 1)])
    .replace('{n}', String(randInt(4, 18)))
    .replace('{ms}', String(randInt(700, 2600)))
    .replace('{pct}', String(randInt(1, 6)));

  return {
    id: makeId('evt'),
    timestamp: randomTimestamp(daysAgo),
    eventType: template.type,
    severity: template.sev,
    title: template.title,
    description,
    affectedService: service,
    relatedFailureReason: template.related,
  };
}

/**
 * The incident story, written by hand so the timeline reads like a real
 * on-call narrative. These events are what the investigation mode surfaces.
 */
function buildIncidentEvents() {
  const raw = [
    [9, 14, 'latency_spike', 'warning', 'Bank API latency rising', 'bank-api-connector', 'gateway_timeout',
      'Upstream bank API p95 latency rose from 480ms to 2.9s across HDFC and ICICI endpoints.'],
    [9, 28, 'latency_spike', 'critical', 'Bank API latency spike (p95 > 6s)', 'bank-api-connector', 'gateway_timeout',
      'p95 latency exceeded 6s. Gateway requests are queueing and starting to hit the 8s timeout.'],
    [9, 36, 'rate_limit', 'warning', 'Connection pool saturated', 'payment-gateway', 'gateway_timeout',
      'Connection pool to bank-api-connector saturated at 200/200; new requests waiting for a slot.'],
    [10, 5, 'latency_spike', 'critical', 'Bank API latency sustained (35 min)', 'bank-api-connector', 'gateway_timeout',
      'Latency sustained above 6s for 35 minutes. Timeout threshold breached on the majority of netbanking attempts.'],
    [10, 42, 'network_error', 'warning', 'Retries saturating gateway', 'payment-gateway', 'gateway_timeout',
      'Client retries tripled request volume on the bank route, amplifying the queue.'],
    [11, 20, 'config_change', 'info', 'Mitigation applied', 'payment-gateway', 'gateway_timeout',
      'Gateway timeout raised from 8s to 15s and retry budget reduced to 1 attempt as mitigation.'],
    [12, 40, 'alert_resolved', 'info', 'Bank API latency recovering', 'bank-api-connector', 'gateway_timeout',
      'Bank API p95 latency back to 1.1s after the upstream provider restarted a gateway node.'],
    [13, 10, 'alert_resolved', 'info', 'Gateway error rate normal', 'payment-gateway', null,
      'Gateway error rate back inside the 1.5% service level objective.'],
  ];

  return raw.map(([h, m, type, sev, title, service, related, text]) => ({
    id: makeId('evt'),
    timestamp: timestamp(0, h, m, randInt(0, 59)),
    eventType: type,
    severity: sev,
    title,
    description: text,
    affectedService: service,
    relatedFailureReason: related,
  }));
}

function buildEvents() {
  const incident = buildIncidentEvents();
  const rows = [...incident];

  // Spread the remaining routine events over the week.
  const remaining = 100 - incident.length;
  for (let i = 0; i < remaining; i++) {
    const daysAgo = randInt(0, 6);
    rows.push(makeRoutineEvent(daysAgo));
  }

  const nowIso = NOW.toISOString();
  for (const row of rows) {
    if (row.timestamp > nowIso) {
      row.timestamp = timestamp(0, Math.max(0, NOW.getHours() - 1), randInt(0, 59), 0);
    }
  }

  rows.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return rows;
}

/* ------------------------------------------------------------------ */
/* Write the files                                                    */
/* ------------------------------------------------------------------ */

/** Write one JSON record per line - easier to read and to diff than indented JSON. */
function writeJsonArray(filename, rows) {
  const body = rows.map((row) => '  ' + JSON.stringify(row)).join(',\n');
  writeFileSync(resolve(DATA_DIR, filename), '[\n' + body + '\n]\n', 'utf8');
}

mkdirSync(DATA_DIR, { recursive: true });

const transactions = buildTransactions();
const events = buildEvents();

writeJsonArray('transactions.json', transactions);
writeJsonArray('systemEvents.json', events);

const isoDay = (d) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

writeFileSync(
  resolve(DATA_DIR, 'meta.json'),
  JSON.stringify(
    {
      // The calendar day the dataset calls "today". src/utils/dataset.js shifts
      // every timestamp by the gap between this date and the real today, so the
      // 7-day window is always correct no matter when the app is opened.
      datasetToday: isoDay(DATASET_TODAY),
      currency: 'INR',
      currencySymbol: '₹',
      transactionCount: transactions.length,
      eventCount: events.length,
      incidentWindow: { start: '09:20', end: '13:10', label: 'Bank API latency' },
      generatedBy: 'scripts/generateData.js',
    },
    null,
    2
  ) + '\n',
  'utf8'
);

// A quick summary so we can see the storyline landed.
const todayPrefix = isoDay(DATASET_TODAY);
const todayRows = transactions.filter((t) => t.timestamp.slice(0, 10) === todayPrefix);
const countReason = (rows, reason) => rows.filter((t) => t.failureReason === reason).length;

console.log('transactions:', transactions.length, ' events:', events.length);
console.log('today rows:', todayRows.length, ' today gateway_timeout:', countReason(todayRows, 'gateway_timeout'));
console.log('week gateway_timeout total:', countReason(transactions, 'gateway_timeout'));
console.log('failed overall:', transactions.filter((t) => t.status === 'failed').length);
