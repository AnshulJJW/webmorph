# ARCHITECTURE

A guided tour of every folder and every important file, in plain language.

---

## The one-sentence version

Plain-data **engines** decide what the screen should be; **React components**
draw whatever the engines decided; **pure functions** do all the maths; nothing
else knows about anything else.

---

## The data flow

```
   User types "why are payments failing?"
            │
            ▼
   CommandBar.jsx                      (a text box; owns nothing but its text)
            │  onSubmit(text)
            ▼
   App.jsx  ── calls ──►  detectIntent(text)        src/engine/intent.js
            │                   │
            │                   ├─ normalise the text
            │                   ├─ score all five intents by keyword weight
            │                   ├─ score urgency separately
            │                   └─ compute confidence (strength + margin)
            │
            ├─ confidence < 55? ──► ClarifyPrompt.jsx  (ask, do not guess) ──┐
            │                                                                │
            ▼                                                                │
   App.jsx  ── calls ──►  buildLayout({ intent, width, a11y, prefs, history })│
            │                                     src/engine/layout.js       │
            │                   │                                            │
            │                   ├─ pick the blueprint for this intent        │
            │                   ├─ drop hidden widgets                       │
            │                   ├─ add priority for pins (+60) and habit (+6) │
            │                   ├─ sort each section by priority             │
            │                   ├─ resize / trim for the device and a11y     │
            │                   └─ record a plain-English rule for each step │
            │                                                                │
            ▼                                                                │
   { sections | steps, density, filters, explain }                           │
            │                                                                │
            ├──────────────► DashboardProvider (context: data + layout)      │
            │                                                                │
            ▼                                                                │
   LayoutRenderer.jsx   widget id ──► src/widgets/index.js ──► <Component/>  │
            │                                                                │
            ▼                                                                │
   Framer Motion animates each widget from its old box to its new one        │
            │                                                                │
            ├──► ExplainPanel.jsx  reads layout.explain and lists the rules ◄─┘
            └──► FeedbackBar.jsx   "was this helpful?" → localStorage
```

---

## Folders

```
webmorph/
├── index.html                 the single HTML page Vite serves
├── api/
│   ├── data.js                GET /api/data - the dataset, read once
│   └── feedback.js            POST /api/feedback - "was this layout helpful?"
├── scripts/
│   ├── generateData.js        writes the mock dataset (run once, committed)
│   └── selfcheck.js           81 assertions over the pure logic
└── src/
    ├── main.jsx               fetches the data, then mounts <App/> into #root
    ├── App.jsx                state + wiring; no detection or layout maths
    ├── data/                  remote.js + dataSource.js (the seam) + the JSON
    ├── engine/                decisions, as plain data (no React)
    ├── utils/                 pure functions (no React)
    ├── hooks/                 reusable React state helpers
    ├── components/            the shell: header, command bar, renderer, panels
    ├── widgets/               the seventeen dashboard widgets
    └── styles/index.css       Tailwind layers, design tokens, a11y, dark console
```

The rule that keeps this clean: **`engine/` and `utils/` never import React.**
That is why `npm run check` can exercise the intent and layout engines in plain
Node, with no browser and no test framework.

---

## `src/data/` — the mock dataset

| File | Contents |
| --- | --- |
| `transactions.json` | 556 payments over 7 days: `id, timestamp, amount, status, failureReason, paymentMethod, region, merchant` |
| `systemEvents.json` | 100 platform events: `id, timestamp, eventType, severity, title, description, affectedService, relatedFailureReason` |
| `meta.json` | The day the data was generated for, currency, counts, incident window |

`relatedFailureReason` is the single most important field in the whole dataset:
it is the link that lets the app connect *"payments are timing out"* to *"the
bank API got slow"*.

---

## How the data gets in

Three files, in the order they run:

| File | Job |
| --- | --- |
| `api/data.js` | The read function. Reads the three JSON files at cold start and returns `{ transactions, systemEvents, meta }`. |
| `src/data/remote.js` | Fetches `/api/data` once, with a 2.5s timeout and a shape check. On any failure it keeps the bundled copy instead. Exposes `remotePayload()` and `dataOrigin()`. |
| `src/data/dataSource.js` | The seam. `getTransactions()`, `getEvents()`, `getMeta()`, `getAlerts()`, `getDataOrigin()`. |

**The ordering is the whole trick.** `src/main.jsx` awaits the fetch and only
then imports `App` - dynamically, on purpose. `utils/dataset.js` reads the
payload once at module scope, so importing `App` any earlier would lock in the
bundled copy before the answer arrived. Because the question is settled before
the first render, every module below `main.jsx` stays synchronous: no loading
state, no async widgets, no spinner.

Going further - letting the server filter and page rather than handing over the
whole window - is a change to `dataSource.js` plus loading state in `App.jsx`.
See the Scalability section of [README.md](README.md).

`getAlerts()` is the open-alert list (critical and warning, last 24 hours, worst
first), shared with the live alerts widget through `openAlerts()` in
`utils/metrics.js`.

### The one thing that goes back out

A layout vote. `src/data/feedback.js` posts `{ intent, helpful, timestamp }` to
`api/feedback.js`, which validates it and answers `{ ok: true }` or a 400
naming the bad field. It is fire-and-forget: the vote is already in
`localStorage`, which is what the UI reads back, so a send that does not land
changes nothing on screen. What travels is the mode key, never the sentence
the operator typed.

---

## `src/engine/` — the decisions

### `intent.js`
Turns a sentence into `{ intent, confidence, matchedKeywords, urgent, … }`.

- `INTENT_META` — labels and descriptions for the five intents, used by the UI.
- `INTENT_KEYWORDS` — the five keyword tables, `[stem, weight]`.
- `URGENCY_KEYWORDS` — scored separately, because "how urgent is this?" is a
  different question from "what do you want?". Urgency raises density only; it
  adds nothing to any intent's score. What opens the incident console is a
  system-state phrase (`is down`, `not reachable`, `broken`), which lives in the
  incident keyword table like any other evidence.
- `detectIntent(text, merchants)` — the main function. It calls
  `extractEntities()` and returns the extracted `filters` alongside the intent.
- `intentFromChoice(id)` — for chips and clarification answers; confidence 100.
- `describeConfidence(result)` — one sentence for the Why panel.

### `entities.js`
Turns the same sentence into `{ filters, matched }` — the *scope* half of the
request, where `intent.js` finds the *task*.

- `METHOD_TERMS`, `REGION_TERMS`, `REASON_TERMS`, `RANGE_TERMS` — a phrase list
  per filter value, longest phrase first.
- `extractEntities(text, merchants)` — the main function. Merchant names are
  **passed in** by the caller rather than imported, so this file obeys the
  no-JSON rule and runs under `npm run check`.
- `normalize(text)` — shared with `intent.js`, which re-exports it.

### `widgetRegistry.js`
Pure configuration: for each of the 17 widgets, its `id`, `title`, `tags`,
`defaultSize` and base `priority`. **No JSX.** The layout engine sorts and
resizes widgets without importing a single component.

### `layout.js`
The heart of the project.

- `BLUEPRINTS` — one per intent. A blueprint is either `sections` (overview,
  report, console, comparison) or `steps` (the investigation). Each entry says
  which widget, how wide, what priority and which presentation `variant`.
- `deviceClass(width)` — `mobile` (<768), `tablet` (<1200), `desktop`.
- `buildLayout({…})` — resolves every widget, applies preferences, history,
  urgency, device and accessibility rules, sorts, trims, and returns the plan
  plus `explain`.

---

## `src/utils/` — the maths

| File | Responsibility |
| --- | --- |
| `dataset.js` | Imports the JSON, **re-bases every timestamp onto the real calendar**, attaches `ms`, `date` and `hour` to each row, exports `transactions`, `systemEvents`, `DAY_KEYS`, `TODAY_START_MS` |
| `metrics.js` | Every calculation: `filterTransactions`, `summarize`, `todayVsBaseline`, `seriesByDay/Hour`, `failuresByReason/Region`, `byPaymentMethod`, `topMerchants`, **`detectRootCause`**, `resolutionSteps` |
| `format.js` | Every number, date and label the user sees — Indian digit grouping, `₹1.20Cr` / `₹3.40L` short forms, relative times, enum → words |
| `csv.js` | `buildCsv(columns, rows)`, `downloadCsv(filename, text)`, `fileStamp()` |
| `chartTheme.js` | The chart palette, light and dark |
| `storage.js` | `localStorage` wrapped in try/catch, plus the key names |

**The business rule worth remembering:** `summarize()` counts revenue from
**successful transactions only**. Failed and pending money was never collected.

**`detectRootCause()` in four steps:** count today's failures per reason →
divide the previous six days by six for a baseline → take the reason with the
biggest *absolute* increase (going 1 → 3 is a 3× jump but not worth waking
anyone) → find today's events whose `relatedFailureReason` matches.

---

## `src/hooks/`

| File | Responsibility |
| --- | --- |
| `usePersistentState.js` | `useState` that also reads and writes `localStorage` |
| `useScreenWidth.js` | Window width as React state (throttled to one update per animation frame) — this is what feeds the layout engine |
| `usePreferences.js` | Pins, hidden widgets and click counts, **stored per intent** |
| `useDashboard.jsx` | The React context every widget reads: rows, events, filters, root cause, density, pin/hide functions |

---

## `src/components/` — the shell

| File | Responsibility |
| --- | --- |
| `AppHeader.jsx` | Identity, current mode, accessibility toggle, Why panel, Reset |
| `CommandBar.jsx` | "What do you want to do?" input plus the five example chips |
| `ClarifyPrompt.jsx` | The low-confidence question |
| `ModeHeader.jsx` | **A different page header per mode** — report masthead, incident severity band, investigation subject |
| `IncidentActions.jsx` | Acknowledge, copy summary to clipboard, export failures — all real |
| `FilterBar.jsx` | Renders only the filters the active blueprint asked for |
| `LayoutRenderer.jsx` | Reads the layout, looks each widget id up, renders and animates it |
| `InvestigationStepper.jsx` | The four-step progress UI with Back/Next |
| `WidgetFrame.jsx` | The card every widget sits in: title, pin, hide, click tracking |
| `KpiTile.jsx` | Shared presentation for the five KPI widgets |
| `ExplainPanel.jsx` | "Why this layout?" — a readout of `layout.explain` |
| `FeedbackBar.jsx` | "Was this layout helpful?", once per mode |
| `ui/` | `Button`, `Badge`, `EmptyState`, `Icon` |
| `charts/ChartTooltip.jsx` | One tooltip for every chart |

---

## `src/widgets/` — the seventeen widgets

`index.js` maps **widget id → component**. That map is the bridge between the
layout engine (which knows only ids) and the UI (which needs components).

KPIs: `KpiRevenue`, `KpiTransactions`, `KpiSuccessRate`, `KpiFailed`,
`KpiAvgTicket`.
Charts: `ChartTransactionsOverTime`, `ChartFailuresByReason`,
`ChartFailuresByRegion`, `ChartMethodComparison`.
Tables: `TableFailedTransactions`, `TableTopMerchants`.
Panels: `TimelineSystemEvents`, `PanelRootCause`, `ChecklistResolution`,
`PanelLiveAlerts`, `BoardMethodComparison`.
Actions: `ActionExportReport`.

**Adding an eighteenth widget is a three-step job:** a metadata entry in
`widgetRegistry.js`, a component file in `widgets/`, one line in `widgets/index.js`.
No other file changes.

Several widgets accept a `variant` prop that the blueprint sets, which is how
one component serves several modes:

| Widget | Variants |
| --- | --- |
| `ChartTransactionsOverTime` | `default` (volume + failures), `revenue` (sales), `byMethod` (four small multiples) |
| `KpiRevenue` | `default`, `hero` (the oversized figure in the report) |
| `PanelRootCause` | `default`, `compact` (incident console, step 4) |
| `TableFailedTransactions` | `default`, `compact` (drops two columns) |
| `PanelLiveAlerts` | `default`, `wide` (two columns in the console) |

---

## Styling

`src/styles/index.css` holds four things:

1. **Base styles** — typography, tabular numbers, focus rings.
2. **Component classes** — `.card`, `.data-table`, `.btn--*`, `.badge--*`.
3. **`html.a11y` overrides** — one class on `<html>` raises the whole type
   scale, strengthens contrast and hides decorative elements.
4. **`.console-scope` overrides** — one wrapper class re-themes every card,
   table, button and badge for the dark incident console. **This is why
   switching to the incident console is a layout decision and not a rewrite of
   seventeen components.**

Design tokens (colours, type scale, radii, shadows) live in
`tailwind.config.js`. No component invents its own hex code.

> One Tailwind rule worth knowing, learned the hard way here: Tailwind only
> emits a class it can **see written out** in the source. `'btn--' + variant`
> is invisible to it, so `Button.jsx` and `Badge.jsx` spell their variant
> classes out in a lookup object.
