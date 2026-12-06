# WebMorph — Intent-Adaptive Operations Dashboard

A payments operations dashboard that **rebuilds its own interface around what
you are trying to do**. You type what you want in plain English, and the screen
reorganises itself into a workspace suited to that task — different widgets, a
different structure, a different density, and in one case a different theme.

Problem statement: **Interfaces That Reconfigure Around User Intent**

**Live demo:** https://webmorph-red.vercel.app

---

## The idea in one paragraph

A normal dashboard shows everyone the same grid of cards and leaves them to
hunt. WebMorph asks a different question: *what are you here to do?* Type
"investigate failed transactions" and the dashboard becomes a four-step
investigation workspace. Type "generate a sales report" and it becomes a
revenue report with an export button. Type "the gateway is down, urgently" and
it becomes a dark, compact incident console. This is not a theme switch and it
is not responsive design — the set of widgets, their order, their size, the page
structure and the chrome around them are all recomputed.

---

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build into `dist/` (deploy to Vercel; `/api` ships with it) |
| `npm run preview` | Serve the production build locally |
| `npm run check` | Run 81 assertions over the intent engine, layout engine and CSV export |
| `npm run generate:data` | Regenerate the mock dataset |

The backend is two Vercel serverless functions. [`api/data.js`](api/data.js)
answers `GET /api/data` with the dataset as a single payload; the browser asks
for it once, before the first render. [`api/feedback.js`](api/feedback.js)
answers `POST /api/feedback` with `{ ok: true }`, or a 400 naming the field
that is wrong, when the thumbs-up or thumbs-down is clicked.

If the data call fails - a cold start that times out, a host that does not execute
`/api`, no network at all - the app falls back to the copy of the same dataset
bundled at build time and carries on. The footer says which source answered,
so the claim is checkable on screen rather than only here.

There is no database, no API key and no third-party service. Deploying to
Vercel needs no configuration beyond "framework: Vite"; `/api` is picked up
automatically.

---

## Technology

React 18 · Vite 5 · JavaScript (no TypeScript) · Tailwind CSS 3 · Recharts ·
Framer Motion · two Vercel serverless functions · JSON · `localStorage`.

No router: WebMorph is one screen whose *content* changes, so URLs would add
ceremony without adding navigation.

---

## The five interface modes

| Mode | Triggered by | What the screen becomes |
| --- | --- | --- |
| **Overview** | "overview", "dashboard", "summary" | A balanced operational dashboard: 5 KPIs, trend, alerts, failure breakdowns, merchants, failure table |
| **Investigate Failures** | "investigate", "why are payments failing", "declined" | A **four-step workspace** — Failed transactions → Root cause → Related system events → Resolution — with a progress stepper, Back/Next, and everything irrelevant removed |
| **Sales Report** | "revenue", "sales", "how much did we earn" | A **report**: document masthead with a generated-at line, an oversized revenue figure, revenue trend, merchant table, CSV export |
| **Urgent Incident** | "down", "outage", "critical", "urgently" | A **dark, high-density incident console**: severity band, live quick actions, compact KPIs, root cause, event timeline, compact failure table |
| **Compare Methods** | "compare UPI and cards", "which method performs better" | A **comparison board**: four aligned columns (UPI, card, netbanking, wallet) with identical metrics in identical positions, plus supporting charts |

---

## How the intent engine works

`src/engine/intent.js` — rule-based keyword scoring. No machine learning, no
network call, no LLM.

1. The sentence is normalised (lower case, punctuation stripped).
2. Each of the five intents owns a keyword table of `[keyword, weight]` pairs.
   Weights run 1–5: `revenue` is worth 5, `merchant` is worth 2. Keywords are
   stored as **stems** — `fail` matches *failed*, *failing* and *failure* — and
   multi-word entries like `root cause` are matched as phrases.
3. Every matching keyword adds its weight to that intent's score.
4. **Urgency is a separate axis, not a sixth intent.** Priority words (`urgent`,
   `asap`, `right now`, `immediately`) say *how fast*, not *what*, so they only
   switch the layout to high density — *"urgent: card declined in North"* stays
   an investigation. What opens the incident console is a sentence about the
   **state of the system** (`is down`, `not reachable`, `broken`, `outage`),
   which is scored as incident evidence like any other keyword. That is how
   *"the payment gateway is down, investigate urgently"* reaches the console
   while *"urgent: card declined in North"* does not.
5. Confidence combines two things:

   ```
   strength = min(1, topScore / 6)            // did we find enough evidence?
   margin   = (topScore − runnerUp) / topScore // is the winner clearly ahead?
   confidence = round(100 × (0.6 × strength + 0.4 × margin))
   ```

6. Below **55%** WebMorph does not guess. It keeps the current screen and asks,
   offering the two best candidates — or all five when nothing matched at all.

Clicking a chip instead of typing returns confidence 100, because nothing was
inferred.

---

## How the sentence also sets the filters

The intent engine answers *"what kind of screen?"*. `src/engine/entities.js`
answers the second half of the same sentence: *"about which data?"*.

> **failed UPI payments in West today**
> → task: investigate failures  →  scope: `method=UPI`, `region=West`, `range=today`

It is the same kind of rule table: a list of phrases per filter value, longest
phrase first so *"credit card"* is found before the bare *"card"* and *"net
banking"* before *"bank"*. Merchant names are matched against the names actually
present in the data, so no list is hardcoded. Single words must match a whole
word (or its plain plural), which is why *"discard these rows"* does not set the
card filter.

Those values are applied on top of the mode's own defaults, and shown as
removable chips under the command bar — so the operator can **see** what the app
inferred and **undo** it in one click. The same list appears in the "Why this
layout?" panel.

One special case: in comparison mode a method is the *subject*, not a filter.
*"Compare UPI and card performance"* must not collapse the four-column board to
one column, so the method filter is dropped there.

---

## How the layout engine works

`src/engine/layout.js` takes **intent + screen width + accessibility setting +
saved preferences + click history** and returns a plain object describing the
screen: sections, widgets, widths, density, which filters to offer, and a list
of plain-English rules explaining every decision.

- Each intent has its own **blueprint** — its own sections in its own structure.
  The investigation blueprint is a list of four steps; the incident blueprint is
  three stacked bands. They are not the overview with cards hidden.
- Widgets are sorted by **priority** inside each section. Pinning adds 60 points
  (so a pin visibly wins), and frequent use adds at most 6 (so habit nudges
  without taking over).
- Below 768px every widget becomes full width and each section keeps only its
  most important widgets. Between 768 and 1200px narrow widgets are widened.
- Accessibility mode raises the type scale, strengthens contrast, widens cards,
  shows fewer widgets at once and turns motion off.
- Everything the engine decided is handed to the **"Why this layout?"** panel,
  which is a readout — it does no reasoning of its own, so it can never disagree
  with the layout you are looking at.

---

## The data and the story

`src/data/` holds 556 transactions and 100 platform events covering seven days,
generated by `scripts/generateData.js` from a fixed seed (so the dataset is
reproducible).

The week is not flat. Volume follows the hour of the day (two peaks, quiet
nights) and the day of the week (weekends lighter, Friday busiest), with a few
percent of random noise on top, so no two days look alike.

The dataset contains a deliberate incident: **today between 09:20 and 13:10,
`gateway_timeout` failures spike more than twentyfold** while an upstream bank
API slows down. Those failures land mostly on **UPI and netbanking in the
West**, because that is where the affected provider nodes sit. The matching
platform events track the **bank API latency** incident minute by minute, from
"Bank API latency rising" to "Bank API latency recovering".

Nothing in the UI hardcodes that story. `detectRootCause()` in
`src/utils/metrics.js` counts today's failures per reason, compares each against
the average of the previous six days, picks the **largest absolute increase**,
and then finds the events whose `relatedFailureReason` matches. If the data
changed, the dashboard would describe whatever was actually wrong.

Timestamps are re-based on load: `meta.json` records the day the data was
generated for, and `src/utils/dataset.js` shifts every row by the whole number of
days between that date and the real today — so "today" is always today and the
09:20–13:10 window is preserved.

---

## What is remembered

All in `localStorage`, all optional, all survivable if storage is unavailable:

| Key | Contents |
| --- | --- |
| `webmorph.preferences.v1` | Pinned and hidden widgets, **stored separately per intent** |
| `webmorph.history.v1` | How often each widget was clicked |
| `webmorph.feedback.v1` | "Was this layout helpful?" answers |
| `webmorph.accessibility.v1` | Accessibility mode on/off |
| `webmorph.checklist.v1` | Resolution checklist ticks |
| `incident.ack.v1` | Incident acknowledgement time |

---

## Scalability: from a read endpoint to a real query API

Every widget reads its data from React context, and App.jsx fills that context
from exactly one module: **`src/data/dataSource.js`**. Nothing else in the app
knows where the rows come from.

Today `/api/data` hands over the whole seven-day window and the browser does
the filtering. That is the right trade at a few hundred rows and the wrong one
at a few million, so the next step is to let the server answer the question:

```js
// src/data/dataSource.js — today
export function getTransactions() {
  return transactions;        // one payload, already fetched
}

// src/data/dataSource.js — with a REST API
export async function getTransactions(filters) {
  const response = await fetch('/api/transactions?' + new URLSearchParams(filters));
  if (!response.ok) throw new Error('transactions: ' + response.status);
  return response.json();
}
```

Three things change with it, and nothing else:

1. **App.jsx** loads the three getters in an effect and holds loading and error
   state. That is the only component that changes.
2. **The server does the filtering and paging**, so the whole week no longer has
   to sit in the browser — `filterTransactions()` becomes the query string. At
   a few hundred rows filtering in the browser is instant; at 5 million it is not.
3. **`src/utils/dataset.js` stops re-basing timestamps**, because real rows
   already carry real dates. The derived `ms`, `date` and `hour` fields stay,
   because every chart buckets on them.

The two engines and all the maths in `src/utils/metrics.js` need **no change at
all**: they take plain arrays and return plain data, and never fetch anything.
That is also why `npm run check` can run them in plain Node.

---

## The other documents

| File | What it is for |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Every folder and file, what it does and how it connects |
| [PROJECT_EXPLANATION.md](PROJECT_EXPLANATION.md) | A beginner-friendly walkthrough of the whole project |
| [LESSONS.md](LESSONS.md) | The same material taught in ten lessons, with self-tests |
| [FAQ.md](FAQ.md) | 46 technical questions and honest answers, limitations included |
| [WALKTHROUGH.md](WALKTHROUGH.md) | Try it yourself: what to type, what changes, and why |

## Known limitations

- **Keyword matching, not language understanding.** The engine has no grammar.
  It will not understand negation ("*not* a sales report"), sarcasm, typos or
  languages other than English. Adding a keyword is a one-line change; that is
  the trade for being explainable.
- **The baseline is six days of mock data.** A real deployment would compare
  against the same weekday, handle seasonality, and need far more history.
- **Root cause is correlation, not proof.** It links a failure spike to events
  that claim the same `relatedFailureReason`. A real system would need traces.
- **The bundle is ~893 kB** (~243 kB gzipped), mostly Recharts and Framer
  Motion. Code-splitting per mode would fix it; it was not worth the complexity
  at this size.
- **One `npm audit` advisory remains**, in `esbuild` via Vite 5. It affects only
  the local dev server (a malicious website could query it while it runs); it is
  not present in the static production build. Clearing it requires a breaking
  jump to Vite 8.
- **Dataset re-basing shifts by whole days**, so if you open the app early in the
  morning, part of "today" sits slightly ahead of the clock.
- **No component test framework.** `npm run check` covers the pure logic (intent
  scoring, layout decisions, CSV escaping); the UI was verified by hand.
