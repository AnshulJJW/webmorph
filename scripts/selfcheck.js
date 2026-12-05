/**
 * Self-check for the parts of WebMorph that are pure logic.
 *
 * Run with:  npm run check
 *
 * This is not a full test framework - it is a short, readable script that
 * asserts the behaviour the project is judged on: that the documented example
 * sentences classify correctly, that each intent really does produce a
 * different layout, and that the CSV escaping is right.
 *
 * It only imports files that contain no JSON and no React, which is exactly why
 * the engines were written that way.
 */

import { detectIntent, intentFromChoice, CONFIDENCE_THRESHOLD } from '../src/engine/intent.js';
import { buildLayout } from '../src/engine/layout.js';
import { buildCsv } from '../src/utils/csv.js';

let passed = 0;
let failed = 0;

function check(description, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    passed++;
  } else {
    failed++;
    console.log('  FAIL  ' + description);
    console.log('        expected: ' + JSON.stringify(expected));
    console.log('        actual:   ' + JSON.stringify(actual));
  }
}

function ok(description, condition) {
  check(description, Boolean(condition), true);
}

/* ------------------------------------------------------------------ */
console.log('\nIntent detection');
/* ------------------------------------------------------------------ */

const EXAMPLES = [
  ['Why are payments failing?', 'investigate_failures'],
  ['Show failed transactions.', 'investigate_failures'],
  ['Investigate declined payments.', 'investigate_failures'],
  ['Investigate failed transactions.', 'investigate_failures'],
  ['Show revenue.', 'sales_report'],
  ['How much did we earn?', 'sales_report'],
  ['Generate a sales report.', 'sales_report'],
  ['Is the payment gateway down?', 'urgent_incident'],
  ['Something is wrong right now.', 'urgent_incident'],
  ['Show critical alerts.', 'urgent_incident'],
  ['The payment gateway is down, investigate urgently.', 'urgent_incident'],
  ['Compare UPI and cards.', 'compare_methods'],
  ['Which payment method performs better?', 'compare_methods'],
  ['Compare UPI and card performance.', 'compare_methods'],
  ['Show me the overview', 'overview'],
];

for (const [sentence, expected] of EXAMPLES) {
  check('"' + sentence + '"', detectIntent(sentence).intent, expected);
}

ok('urgency is detected in "the gateway is down, fix it now"',
  detectIntent('the gateway is down, fix it now').urgent);
ok('urgency is NOT detected in "show revenue"', !detectIntent('show revenue').urgent);
ok('urgency alone does not hijack a sales request',
  detectIntent('show me revenue now').intent === 'sales_report');

const vague = detectIntent('card issues');
ok('a vague request asks instead of guessing', vague.needsClarification);
ok('a vague request offers two candidates', vague.candidates.length === 2);
ok('a vague request is below the threshold', vague.confidence < CONFIDENCE_THRESHOLD);

const nonsense = detectIntent('asdf qwerty');
check('nonsense scores zero confidence', nonsense.confidence, 0);
check('nonsense offers every mode', nonsense.candidates.length, 5);

check('a clicked chip is 100% confident', intentFromChoice('sales_report').confidence, 100);

/* ------------------------------------------------------------------ */
console.log('Layout engine');
/* ------------------------------------------------------------------ */

const desktop = (query, extra = {}) =>
  buildLayout({ intentResult: detectIntent(query), screenWidth: 1440, ...extra });

const shells = {
  'show me the overview': 'standard',
  'investigate failed transactions': 'investigation',
  'generate a sales report': 'report',
  'the gateway is down, investigate urgently': 'console',
  'compare upi and cards': 'comparison',
};

for (const [query, shell] of Object.entries(shells)) {
  check('"' + query + '" uses the ' + shell + ' shell', desktop(query).shell, shell);
}

const investigation = desktop('investigate failed transactions');
check('the investigation has four steps', investigation.steps.length, 4);
check('step titles', investigation.steps.map((step) => step.title), [
  'Failed transactions',
  'Root cause',
  'Related system events',
  'Resolution',
]);

const incident = desktop('the gateway is down, investigate urgently');
check('urgency switches to compact density', incident.density, 'compact');

const overview = desktop('show me the overview');
check('the overview is normal density', overview.density, 'normal');
ok('the overview hides investigation-only widgets',
  overview.explain.hidden.some((entry) => entry.id === 'checklist_resolution'));

/* Mobile */
const mobile = buildLayout({
  intentResult: detectIntent('show me the overview'),
  screenWidth: 400,
});
check('mobile reports the mobile device class', mobile.device, 'mobile');
ok('every mobile widget is full width',
  mobile.sections.every((section) => section.widgets.every((widget) => widget.cols === 12)));
ok('mobile shows fewer widgets than desktop', mobile.visibleCount < overview.visibleCount);

/* Accessibility */
const accessible = buildLayout({
  intentResult: detectIntent('show me the overview'),
  screenWidth: 1440,
  accessibility: true,
});
check('accessibility uses comfortable density', accessible.density, 'comfortable');
ok('accessibility shows fewer widgets', accessible.visibleCount < overview.visibleCount);
ok('accessibility widens narrow widgets',
  accessible.sections
    .filter((section) => section.kind === 'grid')
    .every((section) => section.widgets.every((widget) => widget.cols >= 6)));

/* Preferences */
const pinned = buildLayout({
  intentResult: detectIntent('show me the overview'),
  screenWidth: 1440,
  preferences: { overview: { pinned: ['table_top_merchants'], hidden: ['panel_live_alerts'] } },
});
const mainSection = pinned.sections.find((section) => section.id === 'main');
check('a pinned widget sorts first', mainSection.widgets[0].id, 'table_top_merchants');
ok('a hidden widget is not rendered',
  !mainSection.widgets.some((widget) => widget.id === 'panel_live_alerts'));
ok('hiding is explained as the user\'s own choice',
  pinned.explain.hidden.some((entry) => entry.id === 'panel_live_alerts' && entry.restorable));

/* A pin can ADD a widget the blueprint does not include. */
const added = buildLayout({
  intentResult: detectIntent('generate a sales report'),
  screenWidth: 1440,
  preferences: { sales_report: { pinned: ['panel_live_alerts'], hidden: [] } },
});
ok('a pin can add a widget to a mode that omits it',
  added.sections.some((section) =>
    section.widgets.some((widget) => widget.id === 'panel_live_alerts')));

/* History nudges, but never takes over. */
const nudged = buildLayout({
  intentResult: detectIntent('show me the overview'),
  screenWidth: 1440,
  history: { table_failed_transactions: 500 },
});
const nudgedWidget = nudged.sections
  .find((section) => section.id === 'main')
  .widgets.find((widget) => widget.id === 'table_failed_transactions');
check('history boost is capped at 6 points',
  nudgedWidget.priority - nudgedWidget.basePriority, 6);

/* Preferences are per intent. */
const otherMode = buildLayout({
  intentResult: detectIntent('compare upi and cards'),
  screenWidth: 1440,
  preferences: { overview: { pinned: ['table_top_merchants'], hidden: [] } },
});
check('a pin in one mode does not reorder another',
  otherMode.sections.find((section) => section.id === 'detail').widgets[0].id,
  'chart_method_comparison');

/* No widget is ever left alone on a row with a gap beside it. */
for (const query of Object.keys(shells)) {
  const built = desktop(query);
  for (const section of built.sections) {
    if (section.kind !== 'grid') continue;
    let used = 0;
    let onRow = 0;
    for (let i = 0; i < section.widgets.length; i++) {
      const cols = section.widgets[i].cols;
      if (used + cols > 12) {
        ok('"' + query + '" leaves no gap beside a lone widget', onRow > 1 || used === 12);
        used = 0;
        onRow = 0;
      }
      used += cols;
      onRow++;
    }
    ok('"' + query + '" fills its last row', onRow > 1 || used === 12);
  }
}

/* ------------------------------------------------------------------ */
console.log('Entity extraction');
/* ------------------------------------------------------------------ */

const MERCHANTS = ['Zentra Retail', 'Nimbus Travel', 'Saffron Eats'];

/** Shorthand: the filters extracted from a sentence. */
function scopeOf(text) {
  return detectIntent(text, MERCHANTS).filters;
}

check('method, region and range from one sentence',
  scopeOf('failed UPI payments in West today'),
  { method: 'UPI', region: 'West', range: 'today' });

check('"credit card" resolves to the card method',
  scopeOf('credit card problems').method, 'card');
check('"net banking" resolves to netbanking',
  scopeOf('net banking failures').method, 'netbanking');
check('"timeout" resolves to the gateway_timeout reason',
  scopeOf('why so many timeouts').reason, 'gateway_timeout');
check('"this week" resolves to the 7 day range',
  scopeOf('revenue for this week').range, '7d');
check('a merchant name is matched from the data',
  scopeOf('failures for Saffron Eats').merchant, 'Saffron Eats');

ok('a whole word is required, so "discard" is not the card method',
  scopeOf('discard these rows').method === undefined);
ok('an empty request extracts nothing',
  Object.keys(scopeOf('')).length === 0);

// A comparison is about the methods, so a method there is the subject.
ok('comparison mode does not filter to one method',
  scopeOf('Compare UPI and card performance').method === undefined);

/* ------------------------------------------------------------------ */
console.log('Urgency as a separate axis');
/* ------------------------------------------------------------------ */

const urgentInvestigation = detectIntent('urgent: card declined in North', []);
check('a priority word does not hijack a clear task',
  urgentInvestigation.intent, 'investigate_failures');
ok('...but the request is still marked urgent', urgentInvestigation.urgent);
check('...and the scope is still applied',
  urgentInvestigation.filters,
  { method: 'card', region: 'North', reason: 'card_declined' });

check('an emergency with no task opens the console',
  detectIntent('everything is broken help', []).intent, 'urgent_incident');
check('"system is down" opens the console',
  detectIntent('system is down', []).intent, 'urgent_incident');
check('"payments are down" opens the console',
  detectIntent('payments are down', []).intent, 'urgent_incident');
check('a system-state sentence still beats the investigation verb',
  detectIntent('The payment gateway is down, investigate urgently', []).intent,
  'urgent_incident');

ok('urgency alone still raises density, not a new layout',
  buildLayout({
    intentResult: detectIntent('urgent: card declined in North', []),
    screenWidth: 1440,
  }).density === 'compact');

/* ------------------------------------------------------------------ */
console.log('CSV export');
/* ------------------------------------------------------------------ */

const columns = [
  { key: 'merchant', label: 'Merchant' },
  { key: 'amount', label: 'Amount' },
  { key: 'reason', label: 'Reason', get: (row) => row.reason || '' },
];

const csv = buildCsv(columns, [
  { merchant: 'Kettle & Crumb', amount: 1200, reason: null },
  { merchant: 'Smith, Jones Ltd', amount: 99.5, reason: 'say "no"' },
  { merchant: 'Line\nBreak Co', amount: 0, reason: 'x' },
]);
const lines = csv.split('\r\n');

check('header row', lines[0], 'Merchant,Amount,Reason');
check('a plain row is not quoted', lines[1], 'Kettle & Crumb,1200,');
check('a comma forces quoting', lines[2].startsWith('"Smith, Jones Ltd"'), true);
check('inner quotes are doubled', lines[2].includes('"say ""no"""'), true);
check('a newline forces quoting', csv.includes('"Line\nBreak Co"'), true);

/* ------------------------------------------------------------------ */
console.log('\n' + passed + ' passed, ' + failed + ' failed\n');
process.exit(failed === 0 ? 0 : 1);
