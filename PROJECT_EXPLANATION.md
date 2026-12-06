# PROJECT_EXPLANATION.md

A beginner-friendly walkthrough of WebMorph. Read this top to bottom and you
will be able to explain any file in the project out loud.

This document describes the code **as it actually is**. If you change the code,
change the matching paragraph here.

---

## Part 1 — What the app does, in plain words

A normal dashboard shows everyone the same screen. You scroll, you hunt, you
find the three numbers you actually came for.

WebMorph asks one question — *"What do you want to do?"* — and then **rebuilds
the screen** around the answer. Type "investigate failed transactions" and the
dashboard stops being a dashboard and becomes a four-step investigation.
Type "generate a sales report" and it becomes a report with a masthead and an
export button. Type "the gateway is down, urgent" and it becomes a dark,
compact incident console.

Three things are true about how it does this:

1. **There is no AI.** No API key, no model, no call to anyone else's service.
   The app reads your
   sentence, matches keywords against a table, and adds up scores. You can read
   the whole decision in one file.
2. **The backend is deliberately thin.** Two serverless functions:
   `GET /api/data` serves the dataset, `POST /api/feedback` takes the layout
   vote. The browser does the rest. If the data endpoint is unreachable the app
   falls back to a bundled copy of the same data and still works. Your
   preferences live in `localStorage`. There is no database.
3. **Every decision is visible.** The "Why this layout?" panel is a readout of
   the engine's own output, so it cannot disagree with what you are looking at.

---

## Part 2 — The one diagram that explains everything

```
   You type a sentence
            |
            v
   engine/intent.js            -> which of the 5 intents is this?  how sure?
            |                     is there urgency in the words?
            v
   engine/layout.js            -> given that intent + screen width
            |                     + accessibility + your saved prefs:
            |                     which widgets, in what order, what size,
            v                     which filters, which shell?
   a plain JavaScript object
            |
            v
   components/LayoutRenderer   -> loops over that object and renders
            |                     the matching widget components
            v
   widgets/*.jsx               -> each one reads the shared data from
                                  hooks/useDashboard and draws itself
```

The key idea, and the thing to say first in any interview: **the layout engine
returns data, not UI.** It returns a list that says "KpiRevenue, 6 columns,
first". React then renders that list. Because the decision is data, it can be
tested in plain Node, printed in the explain panel, and reasoned about without
opening a browser.

---

## Part 3 — Every folder, and why it exists

| Folder | What lives there | Rule it follows |
|---|---|---|
| `src/data/` | The three generated JSON files | Data only, no code |
| `src/engine/` | Intent detection, layout decisions, widget catalogue | **Never imports React** |
| `src/utils/` | Maths, formatting, CSV, dataset loading, chart colours | **Never imports React** |
| `src/hooks/` | React hooks: screen width, localStorage, preferences, context | React-aware |
| `src/widgets/` | The 17 self-contained panels | Each reads data from context |
| `src/components/` | The frame around the widgets | Chrome, not content |
| `src/styles/` | One CSS file of design tokens and semantic classes | No per-component CSS |
| `scripts/` | Data generator and the self-check | Run with `node`, not bundled |

**Why the "never imports React" rule matters.** Because `engine/` and `utils/`
are plain functions over plain objects, `npm run check` can import them straight
into Node and assert on their output — 81 assertions, no browser, no test
framework, no jsdom. That one rule is what makes the interesting logic testable.

---

## Part 4 — The data, and the story hidden in it

### `scripts/generateData.js`

Run with `npm run generate:data`. It writes the three JSON files. It uses a
**seeded** random number generator (`mulberry32`) so the "random" data is the
same every time — which means the numbers in the walkthrough, the README and
`FAQ.md` never go stale.

What it produces:

- **556 transactions** over 7 days. Each has `id, timestamp, amount, status,
  failureReason, paymentMethod, region, merchant`.
- **100 system events**. Each has `id, timestamp, eventType, severity,
  description, affectedService, relatedFailureReason`.

### The storyline

The generator does something deliberate. For the six earlier days it makes
ordinary traffic — about 55 to 85 transactions a day depending on the weekday, with
failures spread evenly across the five reasons. For **today** it makes an
ordinary day's worth *plus* 70 transactions in a window between **09:20 and
13:10** where the failure rate jumps to about 45%, most of those failures are
`gateway_timeout`, and most of them land on UPI and netbanking in the West.

Then it writes eight hand-authored system events in that same window telling the
**bank API latency** story end to end, each tagged
`relatedFailureReason: "gateway_timeout"`.

Nothing in the UI hardcodes that story. `detectRootCause()` in
`src/utils/metrics.js` *discovers* it by comparing today against the previous
six days. That is why the root-cause panel is honest: if you regenerated the
data with a different anomaly, the panel would find the new one instead.

### `src/utils/dataset.js`

The generated file has fixed dates. If you open the app three weeks later,
"today" would be empty. So this file **re-bases every timestamp by a whole
number of days**, using `meta.datasetToday`, so the dataset's "today" always
lands on the real today — and the hour-of-day pattern (the 09:20–13:10 window)
is preserved exactly, because it only ever shifts by whole days.

It also pre-computes `ms`, `date` and `hour` on each row so the rest of the app
never has to construct a `Date` inside a loop.

---

## Part 5 — The intent engine (`src/engine/intent.js`)

This is the file people ask about most. It is about 150 lines and does four jobs.

### Job 1 — Normalise the sentence

```js
function normalize(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
}
```

Lowercase, punctuation to spaces. "Why are UPI payments FAILING?!" becomes
`why are upi payments failing`.

### Job 2 — Score each intent against a keyword table

`INTENT_KEYWORDS` maps each of the five intents to a list of `[stem, weight]`
pairs. Weights are 1, 2 or 3 — 3 for a word that is nearly decisive
("failure" for investigation), 1 for a weak hint ("show").

```js
// "decline" matches declined, declines, declining — one stem, several words.
if (word === stem || (stem.length >= 4 && word.startsWith(stem))) ...
```

That prefix rule is a poor man's stemmer. It is three lines and no dependency,
and it covers plural/gerund forms, which is most of what real typing needs. A
stem containing a space is matched as a phrase against the whole sentence
instead, so "root cause" scores as one unit.

Each intent ends up with a raw score (sum of matched weights) and a list of the
words that matched.

### Job 3 — Turn scores into a confidence percentage

Two separate things make us confident:

- **Strength** — how much evidence did the winner collect at all?
  `min(1, winnerScore / FULL_EVIDENCE_SCORE)` where `FULL_EVIDENCE_SCORE = 6`.
- **Margin** — how far ahead of second place is it?
  `(winner - runnerUp) / winner`.

```js
const confidence = Math.round(100 * (0.6 * strength + 0.4 * margin));
```

Strength is weighted higher because a clear, well-evidenced sentence should
score well even if a second intent also matched a little. If confidence is
below `CONFIDENCE_THRESHOLD = 55`, the app does **not** change the layout; it
shows the two highest-scoring intents and asks. That is the honest behaviour:
an interface that throws away your screen on a guess is worse than one that asks.

Type `card issues` and you will see this: about 40%, because "card" points at
comparison and "issue" points at investigation, with nothing to separate them.

### Job 4 — Score urgency separately

```js
const URGENCY_KEYWORDS = ['urgent', 'urgently', 'now', 'right now', 'asap',
  'immediately', 'critical', 'down', 'outage', 'emergency', 'broken', 'severe',
  'sev1', 'p1', 'escalate', 'firefight', 'breach'];
```

Urgency is **not** an intent. It is a modifier, scored on its own, and it does
two things: it adds a small bonus (2 per word, capped at 4) to the incident
intent's score, and it sets `urgent: true`, which the layout engine turns into
high-density mode.

The cap matters. Without it, "urgent urgent urgent revenue report" would become
an incident console. With it, four urgency words cannot outvote the real topic
of the sentence.

The function returns:

```js
{ intent, confidence, matchedKeywords, urgency: { urgent, words }, scores, runnerUp, query }
```

---

## Part 6 — The layout engine (`src/engine/layout.js`)

The most important file in the project.

### Blueprints

Each intent has a **blueprint**: a plain object describing the shape of that
mode. Two kinds exist:

- `kind: 'sections'` — sections of widgets (overview, sales, incident, comparison)
- `kind: 'steps'` — a sequence of named steps (investigation only)

A blueprint names the shell (`standard`, `report`, `console`, `investigation`),
the title and subtitle, which filters to show, which defaults to apply
(investigation and incident default to `range: 'today'`), and the sections —
each with an id, its own `kind` (`strip` for a KPI
row, `grid` for cards) and its widget entries — each entry built by a small
`w(id, cols, priority, variant)` helper, so a widget's width, its rank and its
rendering variant are stated per mode.

**This is why the five modes genuinely differ.** Investigation is not overview
with cards hidden — it is a different *kind* of layout object, rendered by a
different component (`InvestigationStepper`), with its own progress stepper and
Back/Next buttons. The incident mode is not overview in red — it carries
`shell: 'console'`, which re-themes the entire app dark through one CSS class.

### What `buildLayout` actually does

```js
buildLayout({ intentResult, screenWidth, accessibility, preferences, history })
```

1. **Work out the device class** from `screenWidth`:
   `< 768` mobile, `< 1200` tablet, else desktop.
2. **Pick the blueprint** for the detected intent.
3. **Decide density** — `normal` by default; `compact` when the intent is
   urgent or the shell is the console; `comfortable` when accessibility mode is
   on, which wins over both.
4. **For each section, score its widgets.** Base score is the widget's
   `priority` — the blueprint entry's own priority where it gives one,
   otherwise the registry's default — then:
   - `+60` if you pinned it (`PIN_BOOST`)
   - up to `+6` from your interaction history (`HISTORY_BOOST_MAX`)
   - dropped entirely if you hid it (but recorded as `restorable`)
5. **Sort by score, then cap the count.** Mobile and accessibility mode show
   fewer widgets per section — because the point is not "the same screen,
   smaller", it is "less, chosen well".
6. **Resolve widths.** Each widget has `defaultSize.cols` out of 12. On mobile
   every widget becomes 12 (full width) — that is the single-column rule, and it
   lives here, in the engine, not scattered through CSS.
7. **Record the reasoning** in `explain`: which widgets were promoted and why,
   which were hidden, and the numbered list of rules that fired.

### Why pin is +60 and history is capped at +6

Because **you** beat **statistics**. A pin is an explicit instruction, so +60
jumps the widget over anything the engine would otherwise rank first. History is
a guess based on clicks, so it is capped at +6 — enough to nudge a close call,
never enough to reorder a deliberately designed layout. If history could add
+30, the interface would slowly drift into incoherence and nobody could predict
it. This is a deliberate trade, and it is a good answer to "how do you stop the
personalisation making it worse?"

### Pinned widgets that are not in the blueprint

If you pin "Top merchants" and then switch to incident mode — where that widget
is not part of the blueprint — the engine does not silently drop it. It pushes
it into the last grid section with `priority: 100`. Your pin is honoured in a
mode that was never designed for it, which is what a pin should mean.

---

## Part 7 — From layout object to pixels

### `src/components/LayoutRenderer.jsx`

Loops over `layout.sections`. For each section it chooses one of two CSS
strategies:

- **`strip`** — flexbox, where each widget gets `flexGrow: widget.cols` and
  `flexBasis: 0`, with a `minWidth` so KPI tiles never crush. This is how the
  hero revenue tile in sales mode ends up twice the width of its neighbours
  without any special-case code.
- **`grid`** — a 12-column CSS grid with `gridAutoFlow: 'dense'`, where each
  widget gets `gridColumn: span N`.

Then it looks the widget id up in the registry:

```js
const Component = getWidgetComponent(widget.id);
```

`src/widgets/index.js` is a plain object mapping `'kpi_revenue'` to
`KpiRevenue`. That is the whole "dynamic rendering" mechanism — a lookup table.
No `eval`, no dynamic import, no magic. **Adding a widget is two lines:** one
entry in the registry's metadata, one in this map.

### `src/components/WidgetFrame.jsx`

Every widget is wrapped in this. It draws the card, the title, and the pin/hide
buttons, and — importantly — it records interaction:

```js
<div onClickCapture={() => trackWidget(id)}>
```

`onClickCapture` fires on the way *down* the DOM, so any click anywhere inside
the widget counts, without each widget having to report its own clicks.

### `src/hooks/useDashboard.jsx`

A React context. `App.jsx` computes the filtered rows, the summary numbers, the
root cause and the handlers once, and puts them in context. Every widget then
pulls what it needs with `useDashboard()`.

**Why context and not props?** Because widgets are rendered by a loop that does
not know what each one needs. Threading 15 props through `LayoutRenderer` to
reach a widget it has never heard of would be worse. Context is exactly the
right tool for "data that many components at unknown depths need".

---

## Part 8 — The five modes, side by side

| | Overview | Investigate | Sales report | Incident | Compare |
|---|---|---|---|---|---|
| Shell | `standard` | `investigation` | `report` | **`console` (dark)** | `comparison` |
| Kind | `sections` | **`steps`** | `sections` | `sections` | `sections` |
| Header | KPI strip | stepper + progress | masthead | severity band | standard |
| Density | normal | normal | normal | **compact** | normal |
| Default range | 7 days | **today** | 7 days | **today** | 7 days |
| Filters | range, method, region, status | range, method, region, **reason** | range, method, region, **merchant** | range, method | range, region, merchant, status |
| Signature widget | trend chart | 4-step workspace | hero revenue + export | live alerts first | 4-column board |

---

## Part 9 — The parts that have to actually work

The spec said no fake buttons. These are the interactions that do real work:

**CSV export** (`src/utils/csv.js`). `buildCsv(columns, rows)` escapes every
cell — a field containing a comma, a quote or a newline is wrapped in quotes and
its quotes doubled, which is the actual CSV rule most hand-rolled exporters get
wrong. `downloadCsv` makes a `Blob`, calls `URL.createObjectURL`, clicks a
hidden `<a download>`, then revokes the URL. A UTF-8 BOM is prepended so Excel
shows "₹" instead of mojibake. The export respects the **current filters** —
it exports what you are looking at, not the whole dataset.

**Incident quick actions** (`src/components/IncidentActions.jsx`). Acknowledge
writes a timestamp to localStorage and the button changes to show it. Copy
summary builds a plain-text incident summary from the live numbers and writes it
to the clipboard. Export failures downloads a CSV of today's failed rows.

**Resolution checklist**. Tick state is saved per failure reason, with a reset.

**Pin / hide / restore**. Saved per intent, so pinning something in sales mode
does not disturb your investigation layout.

**Feedback**. The thumbs on "Was this layout helpful?" are stored in
localStorage keyed by intent, and the bar only appears when the layout
actually changed mode, and never again for an intent you have already answered
for (`modeChanged && !feedback[result.intent]` in `App.jsx`) — the spec asked
for it not to nag.

---

## Part 10 — Responsive and accessible

**Responsive** is handled in three places, deliberately:

1. `useScreenWidth` reports the width (debounced via `requestAnimationFrame`).
2. The layout engine turns width into a device class and changes *what is shown*
   — fewer widgets, all full-width, lower caps.
3. Tailwind handles *how it looks* — padding, font steps, collapsing the header.

Point 2 is the part worth defending: below 768px the app does not shrink the
desktop layout, it **chooses a shorter list**. Tables get horizontal scroll
inside their own card so the page itself never scrolls sideways.

**Accessibility mode** adds `a11y` to the `<html>` element. One class, and
`src/styles/index.css` raises the whole type scale by about 15%, increases table
and button padding, strengthens borders and text contrast. In the engine it also
lowers the per-section widget caps and forces comfortable density, overriding
compact even during an incident — "reduced
clutter" is a layout decision, not a CSS decision. Framer Motion animation is
disabled in this mode and whenever the OS reports
`prefers-reduced-motion`. Every control is a real `<button>`, focus rings are
visible via `:focus-visible`, and tables use proper `<th scope>`.

---

## Part 11 — Animation (`framer-motion`)

Two features of the library do all the work:

- **`layout`** — put it on a `motion.div` and the element animates to its new
  position whenever the layout changes. No position maths.
- **`layoutId`** — gives each widget a stable identity, so when a widget moves
  from the bottom of overview to the top of a sales report, Framer Motion knows
  it is the *same* widget and slides it there instead of fading one out and
  another in.

`AnimatePresence` handles widgets leaving. `LayoutGroup` makes sure widgets in
different sections animate on the same timeline.

`LayoutRenderer` renders a plain `<div>` instead of a `motion.div` when
animation is off, so reduced-motion users do not pay for the library at all.

---

## Part 12 — Charts (`recharts`)

Four chart types, chosen by what the data has to say:

- **Transactions over time** — a `ComposedChart`: volume as a soft area, failures
  as a line on the same axis. Both are counts, so one axis is honest. (A second
  y-axis would be the single most common dashboard lie.)
- **Failures by reason** — horizontal bars, sorted, **one hue**. Length encodes
  the value; colour is not carrying information, so it does not need five hues.
  The anomalous bar gets emphasis instead of its own colour.
- **Failures by region** — the same form, so the two read as a pair.
- **Per-method trend** — four **small multiples** on a shared scale, rather than
  four coloured lines fighting inside one chart.

Chart colours come from `src/utils/chartTheme.js`, which has a LIGHT and a DARK
set — the dark console gets its own chosen values, not an automatic inversion.
`ChartTooltip.jsx` is one shared custom tooltip so every chart explains itself
the same way.

A note on heights: `ResponsiveContainer` needs a parent with a *resolved* pixel
height. Giving it a percentage-height parent inside a flex card makes it compute
zero and render nothing. Every chart widget therefore sets an explicit
`style={{ height: chartHeight }}`, where `chartHeight` is 190 in compact mode
and 250 otherwise.

---

## Part 13 — Memory (`localStorage`)

`src/hooks/usePersistentState.js` is a `useState` that writes to localStorage,
wrapped in `try/catch` on both read and write — because localStorage throws in
private mode and when the quota is full, and losing your pins should never white-
screen the app.

What is remembered: preferences per intent (pins, hidden widgets, interaction
counts), accessibility mode, resolution checklist ticks, layout feedback, and
the incident acknowledgement. Every key is namespaced with a `webmorph.`
prefix in `src/utils/storage.js`, which also holds `STORE_KEYS` — the list of
keys in one place, so they are easy to find and clear.

What is **not** remembered: the last query, the filters. Both are deliberate —
reopening the app should give you the overview, not drop you into yesterday's
half-finished investigation.

---

## Part 14 — The self-check (`scripts/selfcheck.js`)

`npm run check` runs 81 assertions in plain Node with no test framework:

- each of the five example prompts detects the right intent
- urgency words set `urgent` and promote the incident intent
- the urgency bonus cap holds
- ambiguous input stays below the threshold and offers two choices
- nonsense input offers all five
- each intent produces the right shell and kind
- investigation produces exactly the four named steps, in order
- mobile makes every widget 12 columns and lowers the caps
- accessibility mode lowers caps further and forces comfortable density
- pin promotes, hide removes, pin-outside-blueprint still appears
- the history boost is capped
- preferences for one intent do not leak into another
- CSV escaping handles commas, quotes and newlines

It is the honest answer to "did you test it?" — the engines are pure functions,
so they get real assertions; the rendering was verified by hand in a browser at
desktop, 375px mobile, and in accessibility mode.

---

## Part 15 — How to explain this in two minutes

> "The problem was interfaces that reconfigure around user intent. I built a
> payments operations dashboard with five intents and seventeen widgets.
>
> A rule-based engine scores the user's sentence against a weighted keyword
> table and produces a confidence number; below 55% it refuses to guess and
> asks. Urgency is scored separately, so 'the gateway is down' changes the
> density as well as the mode.
>
> A second engine takes that intent plus the screen width, the accessibility
> setting and the user's saved preferences, and returns a plain data structure
> describing the interface — ordered widgets, sizes, sections, filters, shell.
> React renders that structure. Because the decision is data and the engines
> never import React, I can assert on them in plain Node — `npm run check` runs
> 81 assertions.
>
> The five modes are structurally different, not the same grid with cards
> hidden: the investigation mode is a four-step workspace, the incident mode
> re-themes the whole shell dark and compact, the sales mode is a report with a
> masthead and a working CSV export.
>
> And every decision is inspectable — the 'Why this layout?' panel is a readout
> of the engine's own output, so it cannot disagree with the screen."
