# LESSONS.md — WebMorph, taught in ten lessons

Work through these in order. Each one names the real files, shows real code from
this project (not pseudo-code), explains *why* it works that way, and ends with
questions you should be able to answer out loud before moving on.

If you can answer every self-test here, you can defend this project.

---

# Lesson 1 — The architecture

### The one sentence

A sentence becomes an **intent**, an intent becomes a **layout object**, and the
layout object becomes **React components**.

### The flow

```
your sentence
   -> src/engine/intent.js   : which intent, how confident, any urgency
   -> src/engine/layout.js   : which widgets, order, size, filters, shell
   -> a plain JS object
   -> src/components/LayoutRenderer.jsx : loops and renders
   -> src/widgets/*.jsx      : each draws itself from shared data
```

### The folders

| Folder | Job |
|---|---|
| `src/data/` | three generated JSON files |
| `src/engine/` | the two engines + the widget catalogue |
| `src/utils/` | maths, formatting, CSV, dataset, chart colours |
| `src/hooks/` | React hooks (width, storage, preferences, context) |
| `src/widgets/` | the 17 panels |
| `src/components/` | the frame around the widgets |
| `src/styles/` | one CSS file of tokens and semantic classes |
| `scripts/` | data generator + self-check, run by Node |

### The one rule that shapes everything

**`src/engine/` and `src/utils/` never import React.**

They are plain functions over plain objects. That means `node
scripts/selfcheck.js` can import them directly and assert on their output — 51
assertions, no browser, no test framework. If the engine returned JSX, none of
that would be possible.

### Self-test

1. What are the four stages of the data flow, in order?
2. Why can `npm run check` test the layout engine without a browser?
3. Which folder would you open to change *what* appears on a phone? Which to
   change *how* it looks?

---

# Lesson 2 — The React app shell

### Where it starts

`index.html` has one line that matters:

```html
<div id="root"></div>
```

`src/main.jsx` mounts React into it:

```jsx
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

`StrictMode` is a development-only wrapper that deliberately runs some code
twice to surface accidental side effects. It disappears in the production build.

That is the whole bootstrap. Vite serves `index.html`, which loads
`src/main.jsx`, which renders `App`.

### `src/App.jsx` is the brain, not the body

`App.jsx` holds **all** the state and **none** of the drawing. Read its top and
you can see every piece of state the app has:

```jsx
const [intentResult, setIntentResult] = useState(() => intentFromChoice(INTENTS.OVERVIEW));
const [filters, setFilters] = useState(DEFAULT_FILTERS);
const [explainOpen, setExplainOpen] = useState(false);
const [accessibility, setAccessibility] = usePersistentState(STORE_KEYS.accessibility, false);
```

Two kinds of state, and the difference matters:

- `useState` — forgotten on reload (the query, the filters, which panel is open).
- `usePersistentState` — saved to localStorage (accessibility, pins, checklist).

Then it computes the layout and passes everything down through one context.

### Props, in one paragraph

A prop is an argument to a component. `KpiSuccessRate` takes two:

```jsx
export default function KpiSuccessRate({ id, density }) {
```

`{ id, density }` is **destructuring** — React passes one object of props, and
this pulls two named values out of it. `density` comes from the layout engine,
so the same component renders tighter in the incident console without knowing
anything about incidents.

### Hooks, in one paragraph

A hook is a function starting with `use` that lets a component remember things
or react to changes. This project uses four built-ins — `useState` (remember a
value), `useEffect` (do something after render, like adding a resize listener),
`useMemo` (don't recompute unless inputs changed), `useContext` (read shared
data) — and four of its own in `src/hooks/`.

### Self-test

1. What is the difference between `useState` and `usePersistentState` here?
2. `App.jsx` holds the state but barely renders anything. Why is that good?
3. What does `{ id, density }` in a function signature actually do?

---

# Lesson 3 — The mock data

### The three files

`src/data/transactions.json`, `systemEvents.json`, `meta.json`. All three are
written by `scripts/generateData.js` (`npm run generate:data`).

One transaction:

```json
{
  "id": "txn_0412",
  "timestamp": "2026-12-04T09:41:00.000Z",
  "amount": 3420,
  "status": "failed",
  "failureReason": "gateway_timeout",
  "paymentMethod": "upi",
  "region": "west",
  "merchant": "Cloudkart"
}
```

556 of those over 7 days, plus 100 system events. The count per day is not
fixed: it follows the day of the week (weekends quieter) with a little noise.

### Why the randomness is seeded

```js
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

const rand = makeRandom(20260204);   // one fixed seed, one fixed dataset
```

`Math.random()` would give different data on every regeneration, so every number
in the README, the demo script and the Q&A would go stale. A seeded generator
gives the *same* "random" data every time — reproducible by construction.

### The story planted in the data

Six normal days. Then **today**: 56 ordinary transactions plus 70 more in a
window between **09:20 and 13:10** where the failure rate jumps and most of the
failures are `gateway_timeout`. Eight system events in that window tell the
**bank API latency** story, tagged `relatedFailureReason: 'gateway_timeout'`.

**Nothing in the UI hardcodes this.** `detectRootCause()` discovers it by
comparing today against the previous six days (Lesson 9).

### Arrays and objects, in one paragraph

The dataset is an **array** (an ordered list) of **objects** (named fields).
Almost every calculation in this app is one of three array methods:

```js
rows.filter(r => r.status === 'failed')   // keep some
rows.map(r => r.amount)                   // turn each into something else
rows.reduce((sum, r) => sum + r.amount, 0)// squash to one value
```

If you understand those three lines, you understand `src/utils/metrics.js`.

### Keeping "today" today — `src/utils/dataset.js`

The JSON has fixed dates. Open the app a month later and "today" is empty. So at
load, every timestamp is shifted by a **whole number of days** so the dataset's
today lands on the real today. Whole days only, because that preserves the
hour-of-day pattern exactly — which is what keeps the 09:20–13:10 incident
window intact.

### Self-test

1. Why is the random generator seeded instead of using `Math.random()`?
2. Where is the "Bank API latency" story — in the data or in the UI code?
3. Why shift timestamps by whole days rather than by an exact number of hours?

---

# Lesson 4 — The intent engine

Open `src/engine/intent.js` and follow along.

### Step 1 — normalise

```js
function normalize(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
}
```

`String(text || '')` is defensive: if `text` is `undefined`, this gives `''`
instead of crashing. The regex replaces anything that is not a letter, digit or
space with a space.

### Step 2 — the keyword table

```js
const INTENT_KEYWORDS = {
  [INTENTS.INVESTIGATE]: [
    ['fail', 3], ['failure', 3], ['decline', 2], ['error', 2],
    ['root cause', 3], ['why', 2], ['investigate', 3], ...
  ],
  ...
};
```

Each pair is `[stem, weight]`. Weight 3 means "this word is nearly decisive",
1 means "weak hint".

### Step 3 — matching, with a three-line stemmer

```js
if (word === stem || (stem.length >= 4 && word.startsWith(stem))) return true;
```

So `fail` matches *fail, failed, failing, failure, failures*. The four-character
floor stops short stems matching too much. A stem containing a space (`root
cause`) is matched as a phrase against the whole string instead.

No stemming library, no dependency, covers the cases real typing produces.

### Step 4 — confidence

```js
const strength = Math.min(1, winner.score / FULL_EVIDENCE_SCORE); // 6
const margin = winner.score > 0 ? (winner.score - runnerUp.score) / winner.score : 0;
const confidence = Math.round(100 * (0.6 * strength + 0.4 * margin));
```

Two different worries, both real:
- **strength** — did the winner collect evidence at all?
- **margin** — is it clearly ahead of second place?

Below `CONFIDENCE_THRESHOLD = 55`, the app keeps the current layout and asks,
offering the top two intents. Type `card issues` to see it: about 40%.

### Step 5 — urgency, scored separately

```js
const urgencyBonus = Math.min(
  urgencyKeywords.length * URGENCY_BONUS_PER_WORD, // 2 each
  URGENCY_BONUS_CAP                                // never more than 4
);
```

Urgency is not an intent — it is a modifier. It nudges the incident intent and
sets `urgent: true`, which becomes compact density. The **cap** is the
interesting bit: without it, "urgent urgent urgent urgent revenue report" would
become an incident console. With it, urgency can never outvote the topic.

### Why rule-based at all?

Because the problem statement is about the interface reconfiguring, and this way
every decision is readable, instant, free, offline, and testable. An LLM would
have turned the most interesting part of the project into a black box. The
honest cost: vocabulary outside the tables is not understood — which is exactly
why the confidence threshold exists.

### Self-test

1. Why is confidence two numbers combined rather than just the winning score?
2. What happens below 55% — and why is that better than guessing?
3. What does `URGENCY_BONUS_CAP` prevent? Give the sentence that breaks without it.
4. Why does `['root cause', 3]` need different matching from `['fail', 3]`?

---

# Lesson 5 — The layout engine

`src/engine/layout.js`. This is the file to understand best.

### A blueprint is a description, not code

```js
[INTENTS.SALES_REPORT]: {
  kind: 'sections',
  shell: 'report',
  title: 'Revenue report',
  subtitle: 'Collected revenue, volume and merchant performance',
  filters: ['range', 'method', 'region', 'merchant'],
  sections: [
    {
      id: 'headline',
      kind: 'strip',
      widgets: [
        // Same widget as in overview, but rendered as the report's hero number.
        w('kpi_revenue', 6, 99, 'hero'),
        w('kpi_transactions', 2, 98),
        w('kpi_success_rate', 2, 97),
        w('kpi_avg_ticket', 2, 96),
      ],
    },
    ...
  ],
}
```

Designing a new mode means writing one of these objects. It does not mean
writing layout code. That is the whole reason the five modes can be genuinely
different without the codebase multiplying.

`w(id, cols, priority, variant)` is a three-line helper that builds one widget
entry. Note what it carries: the **width** in 12ths, the **rank** inside this
mode, and a **variant** string. `kpi_revenue` appears in both overview and sales
with a different width, rank and variant each time — the same component, placed
differently. That is how the hero revenue tile happens without a single
`if (mode === 'sales')` anywhere in the component.

Two kinds exist: `sections` (sections of widgets) and `steps` (a sequence of
named stages — only the investigation uses it).

### What `buildLayout` does, in order

```js
buildLayout({ intentResult, screenWidth, accessibility, preferences, history })
```

1. **Device class** from the width:

```js
if (width < BREAKPOINTS.mobile) return 'mobile';   // 768
if (width < BREAKPOINTS.desktop) return 'tablet';  // 1200
return 'desktop';
```

2. **Pick the blueprint** for the intent.
3. **Density** — `normal` by default, `compact` when urgent or in the console
   shell, `comfortable` in accessibility mode (which wins over compact, so an
   urgent incident in accessibility mode is still readable).
4. **Score every widget** in every section.
5. **Sort and cap.**
6. **Resolve widths** out of 12 columns.
7. **Record the reasoning** into `explain`.

### The prioritisation, which is the heart of it

```js
// the blueprint's own rank where it gives one, else the registry default
let priority = entry.priority !== undefined ? entry.priority : meta.priority;

if (pinned.includes(entry.id)) {
  priority += PIN_BOOST;               // 60
}

const clicks = history[entry.id] || 0;
if (clicks > 0) {
  priority += Math.min(clicks, HISTORY_BOOST_MAX);  // 6
}
```

**Why 60 versus 6?** Because an explicit instruction must beat a statistical
guess. A pin says "put this at the top" and +60 guarantees it. History is
inferred from clicks, so +6 can only break a near-tie. If history could add +30,
the interface would drift unpredictably and users would stop trusting it. Being
predictable is worth more than being clever.

### Caps — "less, chosen well"

```js
function capsFor(device, accessibility, isStepMode) {
  if (accessibility) return { strip: 3, grid: isStepMode ? 2 : 4 };
  if (device === 'mobile') return { strip: 4, grid: isStepMode ? 2 : 5 };
  return { strip: Infinity, grid: Infinity };
}
```

On a phone and in accessibility mode the app shows *fewer* widgets — not the
same ones smaller. That is a layout decision, which is why it lives in the
engine and not in CSS.

### Honouring a pin outside the blueprint

If you pin "Top merchants" and switch to incident mode, where that widget is not
in the blueprint, the engine pushes it into the last grid section with
`priority: 100` rather than dropping it. A pin should mean "always".

### Self-test

1. What does `buildLayout` return — components or data? Why does that matter?
2. Explain the 60-versus-6 decision to someone who thinks more personalisation
   is always better.
3. What are the two `kind` values, and which intent uses `steps`?
4. Where does the "single column on mobile" rule live, and why there?

---

# Lesson 6 — Dynamic widget rendering

### The registry: data about widgets, no JSX

`src/engine/widgetRegistry.js`:

```js
kpi_revenue: {
  id: 'kpi_revenue',
  title: 'Total revenue',
  tags: ['kpi', 'revenue', 'sales'],
  defaultSize: { cols: 3 },
  priority: 80,
},
```

The engine needs to sort, resize and hide widgets. It can do all of that from
this file without importing a single line of JSX — which is what keeps it
testable.

### The map: id to component

`src/widgets/index.js`:

```js
export const WIDGET_COMPONENTS = {
  kpi_revenue: KpiRevenue,
  kpi_transactions: KpiTransactions,
  // ... all 17
};

export function getWidgetComponent(id) {
  return WIDGET_COMPONENTS[id] || null;
}
```

### Conditional and dynamic rendering, in one place

`src/components/LayoutRenderer.jsx`:

```jsx
const Component = getWidgetComponent(widget.id);
if (!Component) return null;
return <Component id={widget.id} density={density} />;
```

A **capital-letter variable holding a component** is how you render a component
chosen at runtime in React. `<Component />` renders whatever `Component`
currently is. That is the whole "dynamic UI" mechanism — a lookup table and a
capital letter. No `eval`, no dynamic `import()`, no string-to-component tricks.

Two layout strategies, chosen per section:

```jsx
// strip: flexbox, width proportional to cols
style={{ flexGrow: widget.cols, flexBasis: 0, minWidth: 158 }}

// grid: 12-column CSS grid
style={{ gridColumn: 'span ' + widget.cols + ' / span ' + widget.cols }}
```

The hero revenue tile in sales mode is twice as wide as its neighbours purely
because the engine gave it a bigger `cols`. No special case in any component.

### Sharing data without threading props

`src/hooks/useDashboard.jsx` is a React context. `App.jsx` computes the filtered
rows, the summary, the root cause and the handlers once and puts them in it.
Each widget takes what it needs:

```jsx
const { rows } = useDashboard();
```

**Why context, not props?** Because `LayoutRenderer` renders widgets it has
never heard of. Threading fifteen props through it to reach an unknown widget
would be worse than useless. Context is exactly the tool for "data that many
components at unknown depth need".

### Adding a widget is two lines

One metadata entry in the registry, one entry in `WIDGET_COMPONENTS`. Then put
its id in a blueprint section.

### Self-test

1. Why is `getWidgetComponent(id)` assigned to a capital-letter variable?
2. Why is widget *metadata* in `engine/` but the widget *components* in `widgets/`?
3. How does the hero revenue tile get to be double width?
4. Give the reason context beats props *in this specific app*.

---

# Lesson 7 — Framer Motion

### Two features do all the work

```jsx
<motion.div layout layoutId={widget.id}>
```

- **`layout`** — animate this element to its new position automatically whenever
  the layout changes. No position maths, no measuring.
- **`layoutId`** — a stable identity. When a widget moves from the bottom of the
  overview to the top of a report, Framer Motion recognises it as the *same*
  widget and slides it, instead of fading one out and another in.

`AnimatePresence` handles widgets leaving. `LayoutGroup` keeps widgets in
different sections on one timeline, so the whole screen reflows together rather
than section by section.

### How it is turned off

```jsx
if (!animate) {
  return <div className={className} style={style}>{children}</div>;
}
```

In accessibility mode and when the OS reports `prefers-reduced-motion`,
`LayoutRenderer` renders a plain `div`. Reduced-motion users do not pay for the
animation at all — it is not an animation running at zero duration, it is
genuinely absent.

### Why restraint matters here

The animation exists to show *continuity* — this widget moved, it did not
vanish and get replaced. That is information. Decorative motion in an operations
tool is noise, and in an incident it is actively harmful. So there is no
entrance stagger, no hover bounce, nothing springy on charts.

### Self-test

1. What does `layoutId` add that `layout` alone does not?
2. How is animation disabled, and why is rendering a plain `div` better than a
   zero-duration animation?
3. What job does the animation do for the user?

---

# Lesson 8 — localStorage and personalisation

### The safe wrapper

`src/utils/storage.js`:

```js
const PREFIX = 'webmorph.';

export function readStore(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
```

Three things to notice. **The prefix**, so WebMorph's keys never collide with
anything else on the origin. **The try/catch**, because localStorage throws in
private mode and when the quota is full, and `JSON.parse` throws on corrupt
data — losing your pins must never white-screen the app. **The fallback**, so
every caller gets a usable value.

`STORE_KEYS` lists every key in one object, so they are easy to find and clear.

### The hook

`src/hooks/usePersistentState.js` is a `useState` that writes through:

```jsx
const [accessibility, setAccessibility] = usePersistentState(STORE_KEYS.accessibility, false);
```

Identical to `useState` at the call site, which is the point: components do not
know or care that it is persisted.

### Per-intent preferences

`src/hooks/usePreferences.js` stores preferences **keyed by intent**:

```js
preferences[intent] = { pinned: [...], hidden: [...] }
```

So pinning "Top merchants" in sales mode leaves your investigation layout
untouched. Preferences are about *a job*, not about *you in general*. There is
an assertion for this isolation in the self-check.

### What is deliberately not remembered

The last query and the filters. Reopening the app gives you the overview, not
yesterday's half-finished investigation. Saving everything is not the same as
being helpful.

### Feedback without nagging

```js
setShowFeedback(modeChanged && !feedback[result.intent]);
```

The "Was this layout helpful?" bar appears only when the layout actually changed
mode, and never again for an intent you have already answered for.

### Self-test

1. Name two real situations where localStorage throws.
2. Why are preferences keyed by intent rather than global?
3. Why are the filters *not* persisted?
4. What are the two conditions for the feedback bar to appear?

---

# Lesson 9 — Charts and data processing

### `src/utils/metrics.js` — plain functions, no React

```js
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
```

The `{ ...DEFAULT_FILTERS, ...(filters || {}) }` line means a caller can pass a
partial filter object, or none at all, and still get sensible behaviour.

A plain loop with early `continue`s, not a chain of five `.filter()` calls. It
reads top to bottom, makes one pass, and you can put a breakpoint on any line.

```js
for (const row of rows) {
  if (row.status === 'success') {
    revenue += row.amount;        // revenue counts collected payments ONLY
    successCount++;
  } else if (row.status === 'failed') {
    failedCount++;
    failedAmount += row.amount;   // failed value is tracked separately
  } else {
    pendingCount++;
  }
}
...
avgTicket: successCount === 0 ? 0 : revenue / successCount,
```

Counting failed attempts as revenue is the classic payments-dashboard bug — it
inflates every number on the screen. Note the `successCount === 0 ? 0 : ...`
guard too: an empty filter result must give zero, not `NaN`.

### `detectRootCause` — the function that finds the story

In words: for each failure reason, count today and average the previous six
days. Take the reason with the largest **absolute** increase. Then search the
system events for ones whose `relatedFailureReason` matches, and report them as
the suspected cause.

**Why absolute and not percentage?** Because percentages are unstable on small
numbers — 1 to 3 is +200% and operationally irrelevant, while 1.2 to 27 is what
you care about. Ranking by absolute increase and *reporting* the multiplier
gives the right ordering with the intuitive headline.

On the bundled data it finds: gateway timeout, 27 today versus a 1.2/day
baseline — about 23.1× — 71% of today's failures, ₹53,449 at risk, 09:23 to
13:05, linked to "Bank API latency spike (p95 > 6s)".

**It is not statistically rigorous**, and you should say so if asked: a six-day
mean, no variance, no seasonality, no significance test. What it is, is
transparent — the panel shows the count, the baseline, the multiplier and the
window, so a human can judge it.

### Recharts — form before colour

Four forms, each chosen for what the data has to say:

- **Transactions over time** — a `ComposedChart`: volume as a soft area,
  failures as a line, **on one axis** because both are counts. A second y-axis
  is the most common way a dashboard misleads.
- **Failures by reason** — ranked horizontal bars in **one hue**. Length already
  encodes the value, so colour carries no information and does not need five
  hues; the anomalous bar gets emphasis instead.
- **Failures by region** — the same form, so the two read as a pair.
- **Per-method trend** — four **small multiples** on a shared scale, rather than
  four coloured lines fighting in one chart.

### The chart height trap — worth knowing

```jsx
const chartHeight = density === 'compact' ? 190 : 250;
<div style={{ height: chartHeight }}>
  <ResponsiveContainer width="100%" height="100%">
```

`ResponsiveContainer` measures its parent. A **percentage-height** parent inside
a flex card resolves to zero, the container computes zero, and the chart renders
blank with no error. Every chart widget therefore sets an explicit pixel height.
This cost me real debugging time; it is a good "what went wrong" story.

### Self-test

1. Why does `summarize` filter on `status === 'success'` before summing?
2. Why rank root causes by absolute increase rather than percentage?
3. Why is the time-series chart on one axis?
4. What makes a Recharts chart render blank, and what is the fix?

---

# Lesson 10 — The complete flow

Follow one sentence all the way through. You type **"investigate failed
transactions urgently"** and press Enter.

**1. The input.** `src/components/CommandBar.jsx` holds the text in local state
and calls `onSubmit` with it.

**2. Detection.** `App.jsx` calls `detectIntent(query)`. The engine normalises
the text, matches `investigate` (3), `fail` (3) and `transaction` (1) for the
investigation intent, finds `urgently` in the urgency list, and returns an
intent with a confidence above 55 and `urgency.urgent === true`.

**3. The decision.** Confidence clears the threshold, so no clarification is
needed. `App.jsx` stores the result and merges the mode defaults into the
filters — the investigation blueprint defaults `range: 'today'`.

**4. Layout.** A `useMemo` calls `buildLayout` with the intent, the current
screen width, the accessibility flag, the saved preferences for *this intent*
and the interaction history. It returns `kind: 'steps'`,
`shell: 'investigation'`, four named steps, the filter list including `reason`,
and an `explain` object.

**5. Rendering.** `App.jsx` sees `kind === 'steps'` and renders
`InvestigationStepper`, which renders the current step's sections through
`LayoutRenderer`, which looks each widget id up in `WIDGET_COMPONENTS` and
renders it with its resolved `cols` and the mode's `density`.

**6. Data.** Each widget calls `useDashboard()` and reads the already-filtered
rows. `PanelRootCause` calls `detectRootCause` and reports gateway timeout,
27 today versus a 1.2 baseline, with "Bank API latency spike (p95 > 6s)" linked.

**7. Animation.** Widgets that exist in both the old and the new layout share a
`layoutId`, so Framer Motion slides them to their new positions. Widgets that
left fade out through `AnimatePresence`.

**8. Explanation.** `ExplainPanel` prints `layout.explain` — the intent, the
confidence and how it was reached, the matched keywords, the urgency words, the
device class, the accessibility state, which widgets were promoted and why,
which were left out, and the numbered rules that fired. Because it reads the
same object the renderer used, it cannot disagree with the screen.

**9. Feedback.** The mode changed and you have not rated the investigation
layout before, so the thumbs appear once. Your answer goes to localStorage.

**10. Interaction.** You click inside "Failed transactions";
`WidgetFrame`'s `onClickCapture` increments that widget's counter for this
intent. Next time you investigate, it is worth up to six more points.

### Now read the code in this order

1. `src/engine/intent.js` — top to bottom, about 150 lines.
2. `src/engine/layout.js` — read the blueprints first, then `buildLayout`.
3. `src/components/LayoutRenderer.jsx` — see the loop that turns data into UI.
4. `src/App.jsx` — see where everything is wired together.
5. `scripts/selfcheck.js` — see what is actually asserted.

### Final self-test

1. Trace "generate a revenue report for last week" through all ten steps. What
   is the shell, the kind, and which filter appears that overview does not have?
2. Someone says "this is just conditional rendering with extra steps." Answer
   them in three sentences.
3. Which single architectural rule makes the logic testable, and what would
   break if you violated it?
4. Name three things the app deliberately does *not* do, and why each is a
   defensible choice.
