# FAQ

Technical questions and answers about WebMorph. Answers describe only
what is actually implemented. Where something is a limitation, it says so —
claiming a feature you do not have is the fastest way to lose a technical
conversation.

Keep the answers short when you say them out loud. The extra detail here is so
you can go deeper if pushed.

---

## A. The core idea

**1. What problem does this solve?**

A dashboard has one layout and many users with different jobs. The person
checking yesterday's revenue and the person chasing a live outage need different
screens, but they get the same grid and have to hunt. WebMorph takes a sentence
describing the user's intent and reconfigures the interface around it: different
widgets, different order, different sizes, different filters, and in two modes a
structurally different layout.

**2. Is this just showing and hiding cards?**

No, and that was the specific thing I set out to avoid. Two of the five modes
are not grids at all. The investigation mode is a four-step workspace —
Failed transactions → Root cause → Related system events → Resolution — rendered
by a different component (`InvestigationStepper`) with a progress stepper and
Back/Next. The incident mode carries `shell: 'console'`, which re-themes the
entire application dark and compact. The sales mode has a report masthead
instead of a dashboard header and promotes revenue to a hero tile at double
width. Hidden cards are a side effect, not the mechanism.

**3. Why five intents and not an open-ended system?**

Because five is enough to prove the mechanism and small enough that every mode
could be designed properly. An open-ended system would have produced five
mediocre modes or one generic one. Adding a sixth is a blueprint object in
`layout.js` and a keyword row in `intent.js` — the architecture does not
constrain the number; the time budget did.

---

## B. Intent detection

**4. How does intent detection work?**

`src/engine/intent.js`. The sentence is lowercased and punctuation stripped.
Each of the five intents has a weighted keyword table — weight 3 for a nearly
decisive word, 1 for a weak hint. Every keyword that matches adds its weight to
that intent's score. The highest score wins, and the scores also produce a
confidence percentage. It returns the intent, the confidence, the matched
keywords, the urgency result and the full score table.

**5. Does it use an LLM or any AI API?**

No. There is no API key, no model, no network call anywhere in the app. It is
keyword scoring you can read in about 150 lines. I made that choice
deliberately: the problem statement is about the *interface* reconfiguring, and
a rule-based engine makes every decision inspectable, instant, free, offline
and testable. An LLM would have made the most interesting part of the project a
black box.

**6. What is the downside of a rule-based engine, honestly?**

It cannot understand a sentence whose words it has never seen. "Why is money
not arriving?" will not score for investigation, because none of those stems are
in the table. A language model would handle that. The mitigation is the
confidence threshold: when the engine does not have enough evidence, it refuses
to guess and asks, rather than reconfiguring wrongly. The architecture also
isolates the damage — `detectIntent` is one function with one return shape, so
swapping in a model-based classifier would not touch the layout engine or any
component.

**7. How do you handle plurals and word variations without a stemming library?**

A three-line rule in `keywordMatches`: a word matches a stem if it is equal to
it, or if the stem is at least four characters and the word starts with it. So
the stem `decline` matches *declined, declines, declining*, and `fail` matches
*fail, failed, failing, failure, failures*. The four-character floor stops
short stems from over-matching. A keyword containing a space is matched as a
phrase against the whole normalised string, so "root cause" and "right now"
score as single units.

**8. How is confidence calculated?**

Two signals combined:

```js
strength = min(1, winnerScore / 6)
margin   = (winnerScore - runnerUpScore) / winnerScore
confidence = round(100 * (0.6 * strength + 0.4 * margin))
```

Strength asks "did the winner collect real evidence at all?" and margin asks
"is it clearly ahead of second place?" Both matter: a sentence can match one
keyword and nothing else (high margin, low strength) or match two intents
heavily (high strength, low margin). Neither should produce high confidence.

**9. Why 0.6 and 0.4? Why not 50/50?**

Strength is weighted higher because a well-evidenced sentence should score well
even when a second intent picks up a point or two in passing. "Investigate
failed gateway transactions" matches three investigation keywords; the fact that
"transactions" also nudges overview should not cost much confidence. With 50/50
that sentence scored lower than felt right when I tried it, so strength carries
more weight. The numbers are tuned against the five example prompts plus
ambiguous cases, not derived from theory — and I would say that rather than
pretend otherwise.

**10. What happens when confidence is low?**

Below `CONFIDENCE_THRESHOLD = 55` the app **does not change the layout**. It
keeps what you are looking at and shows a clarification strip offering the two
highest-scoring intents as buttons. Try `card issues` — about 40%, because
"card" points at comparison and "issue" at investigation. If nothing matches at
all, it offers all five.

**11. Why keep the old layout instead of showing a best guess?**

Because the cost is asymmetric. If it guesses right, you saved one click. If it
guesses wrong, it threw away the screen you were working on and you have to
rebuild your context. An interface that reconfigures aggressively on weak
evidence is worse than a static one. Asking is the cheap, honest option.

**12. How is urgency handled, and why isn't it just a sixth intent?**

Urgency is a separate axis, scored by its own keyword list — urgent, now, down,
asap, critical, outage, p1 and so on. It does two things: adds a small bonus to
the incident intent's score, and sets `urgent: true`, which the layout engine
turns into compact density. It is not an intent because it is orthogonal — "urgent
revenue report" is a *sales* need delivered densely, and that only works if
urgency and topic are independent inputs.

**13. Couldn't someone spam urgency words to force an incident console?**

No, and that is why the bonus is capped. Each urgency word adds 2, but the total
bonus stops at 4 (`URGENCY_BONUS_CAP`). Four urgency words cannot outvote the
actual topic of the sentence. `npm run check` asserts this — "urgent urgent
urgent urgent revenue report" still resolves to the sales intent.

**14. "The payment gateway is down, investigate urgently" contains
"investigate". Why doesn't it open the investigation workspace?**

Because scoring is additive and this sentence pushes harder on incident. It
scores "investigate" for investigation, but "gateway", "down" and the incident
keywords plus the urgency bonus put the incident intent ahead. That is the right
answer operationally too — during a live outage you want the console, not a
four-step analytical workflow. You can see the whole score table in the
"Why this layout?" panel.

---

## C. The layout engine

**15. Walk me through the layout engine.**

`buildLayout({ intentResult, screenWidth, accessibility, preferences, history })`
in `src/engine/layout.js`. It:

1. turns the screen width into a device class (mobile < 768, tablet < 1200, else desktop);
2. picks the blueprint for the intent — a plain object naming the shell, title, filters, defaults and sections;
3. decides density (`normal` by default, `compact` when urgent or in the console shell, `comfortable` when accessibility mode is on, which wins over both);
4. scores each widget in each section: base priority, +60 if pinned, up to +6 from interaction history, removed if hidden;
5. sorts by score and caps how many each section may show, with lower caps on mobile and in accessibility mode;
6. resolves each widget's width out of 12 columns — forced to 12 on mobile;
7. records the reasoning in an `explain` object.

It returns a plain data structure. It renders nothing.

**16. Why does the engine return data instead of JSX?**

Three concrete benefits. It can be asserted on in plain Node, because it never
imports React — that is what `npm run check` does, 81 assertions with no test
framework and no browser. It can be displayed, which is what the
"Why this layout?" panel is — a readout of the same object the renderer
consumed, so the explanation cannot drift from the screen. And it keeps the
decision in one file instead of spread across conditional JSX in twenty
components.

**17. What is a blueprint?**

The declarative description of one mode. It names the shell (`standard`,
`investigation`, `report`, `console`, `comparison`), the title and subtitle, which filter
controls to show, which filter defaults to apply, and its sections — each with
an id, its own kind (`strip` for a KPI row, `grid` for cards) and its widget
entries, written with a small `w(id, cols, priority, variant)` helper so width,
rank and rendering variant are stated per mode. Investigation sets
`kind: 'steps'`, each step being a named stage with its own sections. Designing a new mode means
writing one of these objects; it does not mean writing layout code.

**18. How are widgets prioritised?**

Each widget has a default `priority` in `src/engine/widgetRegistry.js` — my
editorial judgement of how important it is in general — and a blueprint may
override it for its own mode, which is how revenue ranks first in the sales
report and the alerts panel ranks first in the incident console. The engine then
adjusts that base per user: `PIN_BOOST = 60` for a pinned widget, up to `HISTORY_BOOST_MAX = 6`
from how often you have interacted with it, and removal if you hid it. Sort
descending, cap, done.

**19. Why is the pin boost ten times the history boost?**

Because an explicit instruction must beat a statistical guess. A pin means "I
want this at the top" and +60 guarantees it jumps the designed ordering. History
is inferred from clicks, so +6 can only nudge a near-tie — it can never reorder
a deliberate layout. If history could add +30, the interface would drift
unpredictably and users would stop trusting it. That is the central trade-off in
personalisation and I would rather be predictable than clever.

**20. How does the interaction history actually work?**

`WidgetFrame` wraps every widget in a div with `onClickCapture`, which fires on
the capture phase so any click inside the widget counts without each widget
reporting its own. That increments a counter per widget id per intent in
localStorage. The boost is literally
`Math.min(clicks, HISTORY_BOOST_MAX)` — one point per click, capped at six. I
kept it that simple on purpose: I have to be able to explain to a user why their
widget moved, and "you have used it four times, so it gained four points" is
explainable, and it is the exact sentence the explain panel prints. A decay function or a recency weighting
would be more sophisticated and less defensible.

**21. What happens if I pin a widget that isn't part of another mode's
blueprint?**

The engine does not silently drop it. If a pinned widget is not in any section
of the current blueprint, it is inserted at the front of the last grid section
with `priority: 100`. A pin means "always show me this", so honouring it in a
mode that was never designed for it is the correct reading. There is an
assertion for this in the self-check.

**22. How do you stop personalisation from degrading the interface over time?**

Three bounds. The history boost is capped at +6. Preferences are stored *per
intent*, so pinning something in sales mode cannot disturb your investigation
layout. And on mobile and in accessibility mode the per-section caps still apply, so a
promoted widget displaces rather than adds — the screen never grows where space
is tight. Plus the hidden list is shown in the explain panel with a "Show"
button beside each, so nothing can be hidden and forgotten.

---

## D. Data and analysis

**23. Where does the data come from, and is the storyline hardcoded?**

`scripts/generateData.js` writes 556 transactions over 7 days and 100 system
events into `src/data/`. It uses a seeded PRNG so the numbers are identical on
every machine. The generator deliberately creates an anomaly — a window today
between 09:20 and 13:10 where the failure rate roughly triples and the failures
are mostly `gateway_timeout` — plus eight hand-written system events in that
window tracking a bank API latency incident, each tagged
`relatedFailureReason: 'gateway_timeout'`.

The **storyline is in the data; the finding is not hardcoded in the UI**.
`detectRootCause()` in `src/utils/metrics.js` compares each failure reason's
count today against its average over the previous six days, takes the largest
absolute increase, and then looks for system events whose
`relatedFailureReason` matches. If you regenerated with a different anomaly, the
panel would report the new one.

**24. So what does it actually find?**

Gateway timeout: 27 occurrences today against a baseline of about 1.2 a day —
roughly 23.1× — making up 71% of today's failures, ₹53,449 of value at risk,
concentrated between 09:23 and 13:05, with "Bank API latency spike (p95 > 6s)"
as the linked platform event. Every one of those figures is computed at render time from the
same array the tables and charts read.

**25. Why absolute increase and not percentage increase?**

Because percentage increase is unstable on small numbers. A reason that went
from 1 to 3 is a 200% jump but operationally irrelevant; the gateway timeout
going from 1.5 to 16 is what you care about. Ranking by absolute increase and
*reporting* the multiplier gives the right ordering with the intuitive headline
number. It is a deliberate choice and a fair thing to be challenged on.

**26. Is this statistically rigorous?**

No, and I would not claim it is. It is a six-day mean with no variance estimate,
no seasonality, and no significance test. On seven days of data a z-score would
be theatre. What it is, is transparent: the panel shows the count, the baseline,
the multiplier and the window, so a human can judge it. A production version
would want a longer baseline, day-of-week handling and a confidence interval.

**27. Does the revenue figure include failed transactions?**

No. `summarize()` sums `amount` only for rows with `status === 'success'`.
Counting failed attempts as revenue is the classic payments-dashboard bug. The
average ticket is computed the same way — successful value over successful
count.

**28. How does the app stay correct when the dataset's dates go stale?**

`src/utils/dataset.js` re-bases every timestamp by a **whole number of days** at
load, using `meta.datasetToday`, so the dataset's "today" always lands on the
real today. Shifting only by whole days preserves the hour-of-day structure
exactly, which is what keeps the 09:20–13:10 incident window intact. Rows that
would land in the future are clamped.

---

## E. React, state and rendering

**29. How does dynamic rendering work — how does a layout object become
components?**

`src/widgets/index.js` is a plain object mapping widget id to component, and
`LayoutRenderer` does `const Component = getWidgetComponent(widget.id)` and
renders it. That is the whole mechanism: a lookup table. No `eval`, no dynamic
`import()`, no string-to-component tricks. Adding a widget is two lines — one
metadata entry in the registry, one entry in this map.

**30. How is state managed? Why context rather than Redux or Zustand?**

All the state lives in `App.jsx` — the intent result, the filters, the
preferences, accessibility, the panels — and is passed down through one React
context (`useDashboard`). Context is right here because widgets are rendered by
a loop that does not know what each one needs; threading fifteen props through
a renderer to reach a widget it has never heard of would be worse. A state
library would add a dependency and a concept for a single-screen app with one
coherent state object. If this grew to several routes with independent data, I
would reconsider.

**31. Isn't one big context going to re-render everything?**

Yes, a change to the context re-renders the widget tree. For 17 widgets over 500
rows that is imperceptible, and I measured by using it rather than assuming. The
expensive work is memoised where it matters: `buildLayout`, the filtered rows,
the summary and the root cause are all `useMemo` with explicit dependency
arrays, so filtering 556 rows does not rerun on an unrelated state change. If
the dataset were 500,000 rows the filtering would move off the main thread or
into a pre-aggregated structure — that is the honest scaling answer.

**32. Where does the responsive behaviour live?**

Deliberately in three places. `useScreenWidth` reports the width, throttled to
one update per animation frame. The **engine** turns width into a device class
and changes *what is shown* — on mobile every widget becomes full width and the
per-section caps drop. **Tailwind** handles how it looks — padding, type steps,
the collapsed header. The important part is that mobile is not a shrunken
desktop: the engine chooses a shorter list of widgets, because less is the point.

**33. How do you avoid horizontal overflow with wide tables on a phone?**

The scroll is scoped to the table's own card (`overflow-x-auto` on a wrapper),
so the table scrolls inside itself and the page never scrolls sideways. Charts
use `ResponsiveContainer` with a fixed pixel height rather than a percentage —
a percentage-height parent inside a flex card resolves to zero and the chart
renders blank, which is a mistake I actually hit and fixed.

**34. What does accessibility mode really change?**

It adds an `a11y` class to the `<html>` element, and that one class does a lot:
`src/styles/index.css` raises the whole type scale by about 15%, increases
table and button padding, and strengthens borders and text contrast. In the
engine it also lowers the per-section widget caps and forces comfortable
density, because "reduced clutter" is a layout decision, not a CSS one.
Animation is disabled in this mode and whenever the OS reports
`prefers-reduced-motion`. Throughout the app, every control is a real
`<button>`, focus rings are visible via `:focus-visible`, and tables use
`<th scope>`.

**35. How does the animation work?**

Framer Motion, two features. `layout` on a `motion.div` animates an element to
its new position automatically when the layout changes — no position maths.
`layoutId` gives each widget a stable identity, so a widget that moves from the
bottom of the overview to the top of a report *slides* there rather than fading
out and a different one fading in. `AnimatePresence` handles widgets leaving and
`LayoutGroup` keeps sections on one timeline. When animation is off,
`LayoutRenderer` renders a plain `div` instead of a `motion.div`, so
reduced-motion users do not pay for it at all.

**36. Why are the charts coloured the way they are?**

Form before colour. The failure breakdowns are ranked horizontal bars in a
**single hue** — length already encodes the value, so colour is not carrying
information and does not need five hues; the anomalous bar gets emphasis
instead. The time series puts volume and failures on **one axis**, because both
are counts and a second y-axis is the most common way a dashboard misleads. The
per-method trend is four **small multiples** on a shared scale rather than four
coloured lines in one chart. Status colours (success/warning/danger) are
reserved for status and always paired with a text label, never colour alone. The
dark console has its own chosen palette in `src/utils/chartTheme.js` — not an
automatic inversion of the light one.

---

## F. Features that have to work

**37. How does CSV export work without a server building the file?**

Entirely in the browser. `buildCsv(columns, rows)` in `src/utils/csv.js` builds
the text, escaping every cell properly — a field containing a comma, a quote or
a newline is wrapped in quotes with its own quotes doubled, which is the real
CSV rule most hand-rolled exporters get wrong. Then a `Blob`,
`URL.createObjectURL`, a click on a hidden `<a download>`, and
`URL.revokeObjectURL`. A UTF-8 BOM is prepended so Excel renders "₹" correctly.

**38. Does the export respect the filters?**

Yes — it exports the rows currently selected, not the whole dataset. It reads
the same filtered array the tables and charts read, which is the only way the
file can match what the user is looking at.

**39. Are the incident quick-action buttons real?**

Yes. **Acknowledge** writes a timestamp to localStorage and the button changes
to show the time (clicking again clears it). **Copy summary** builds a
plain-text incident summary from the live numbers and writes it to the clipboard
with the Clipboard API. **Export failures** downloads a CSV of today's failed
rows. There are no placeholder buttons anywhere in the app — that was an
explicit requirement and I held to it.

**40. What is stored in localStorage, and what deliberately isn't?**

Stored: preferences per intent (pins, hidden widgets, interaction counts),
accessibility mode, the resolution checklist ticks, layout feedback, and the
incident acknowledgement. Every key is namespaced with a `webmorph.` prefix and
listed in `STORE_KEYS` in `src/utils/storage.js`, and every read and write is
wrapped in `try/catch` — localStorage throws in private mode and on quota
errors, and losing your pins should never white-screen the app.

Not stored: the last query and the filters. Reopening the app should give you
the overview, not drop you into yesterday's half-finished investigation.

---

## G. Engineering process

**41. What did you actually test?**

`npm run check` runs 81 assertions in plain Node — the five example prompts, the
urgency bonus and its cap, the ambiguity threshold and the two offered choices,
nonsense input offering all five, the correct shell and kind per intent, the four
investigation steps in order, mobile forcing 12 columns and lowering caps,
accessibility lowering caps and forcing comfortable density, pin promoting, hide
removing, pin-outside-blueprint still appearing, the history cap, per-intent
preference isolation, and CSV escaping of commas, quotes and newlines.

The rendering I verified by hand in a browser: all five modes, all four
investigation steps, the clarification path, 375px mobile, accessibility mode,
CSV download, pin/hide/restore, and per-intent preference isolation. `npm run
build` completes with no errors and no console errors at runtime.

**42. Why 81 assertions in a script instead of Jest or Vitest?**

Because the logic worth testing is pure functions over plain objects, and the
"never import React" rule means Node can import them directly. A test framework
would add a dependency, a config file and a watcher to run assertions that
`node scripts/selfcheck.js` already runs in under a second. If this project
grew component tests, I would add Vitest — the need would then be real.

**43. What would you do differently with more time?**

Component tests for the renderer and the stepper, which are currently only
verified by hand. Code-splitting the chart library — the bundle is about 880 kB
raw, 240 kB gzipped, and Recharts is most of it. And a longer dataset so the
root-cause baseline could handle day-of-week seasonality instead of a flat
six-day mean.

**44. What are the real limitations?**

- The intent engine cannot handle vocabulary outside its keyword tables.
- The root-cause analysis is a six-day mean with no significance test.
- The data is a static bundled file; there is no live ingestion.
- Preferences are per-browser, not per-account — there is no auth.
- The bundle is not code-split, so first load pulls all of Recharts.
- One dev-only advisory remains in `npm audit` for esbuild via Vite; clearing it
  needs a major Vite upgrade and it does not affect the built static site.

**45. How would you scale this to real production data?**

The filtering and aggregation in `src/utils/metrics.js` is the boundary. Those
functions take an array and return numbers, so they would be replaced by API
calls returning the same shapes — nothing in the engines or the widgets would
change. The intent engine and layout engine are unaffected by data volume
entirely; they only ever see an intent and a few settings. That separation was
the point of keeping them React-free and data-only.

**46. How would you add a sixth intent?**

Four edits, no new concepts: add the intent id and its keyword row in
`intent.js`, add a blueprint in `layout.js`, add any new widget to the registry
and the component map, and add an example chip in the command bar. If the new
mode needs a layout shape that is neither a grid nor steps, that is a new
renderer — which is the honest limit of the current design and exactly where I
would expect the next real work to be.

---

## H. The backend

**47. What is the backend, exactly?**

Two Vercel serverless functions. `api/data.js` answers `GET /api/data` with
`{ transactions, systemEvents, meta }` — the dataset the dashboard renders. It
reads the three generated JSON files at cold start, not per request, and sets
`Cache-Control: s-maxage=300` because nothing in it is per-user.
`api/feedback.js` answers `POST /api/feedback` with the layout vote. That is
the whole server.

It is deliberately small. The problem WebMorph solves — an interface that
restructures itself from a sentence — is decided in the browser, so a larger
server would add deployment surface and change nothing on screen. What the
endpoint does buy is a real seam: the app no longer assumes its data is a file
it was compiled with.

**48. Why is there a fallback to bundled JSON? Isn't that having it both ways?**

It is, and on purpose. `src/data/remote.js` fetches `/api/data` with a 2.5
second timeout and a shape check; if anything goes wrong — a cold start that
runs long, a host that does not execute `/api`, a captive-portal page returned
with a 200, no network at all — it uses the copy of the same dataset bundled
at build time instead. The footer names whichever source answered.

Two reasons. A demo should not be killed by conference wifi or a cold start.
And the fallback is what makes the endpoint safe to add late: the app's
behaviour is identical either way, so the backend cannot break a working
submission.

The honest cost: the dataset ships twice, once in the bundle and once behind
the endpoint, and there is a branch to explain. With a real database the
bundled copy would go, and the fallback would become an error state.

**49. How does the app avoid loading states if it fetches its data?**

By fetching before React exists. `src/main.jsx` awaits `loadRemote()`, and only
then imports `App` — dynamically, which is the part that matters.
`src/utils/dataset.js` reads the payload once at module scope, so a static
import of `App` would run it before the answer arrived and the fetch would be
wasted. Because the question is settled before the first render, every module
below `main.jsx` stays synchronous: no spinner, no async widgets, no loading
branch in seventeen components.

The trade is that the first paint waits for one round trip, bounded by the
timeout. For a dashboard that is the right way round — a brief wait beats a
page of skeletons.

**50. What does POST /api/feedback do, and why is it fire-and-forget?**

It takes `{ intent, helpful, timestamp }` and answers `{ ok: true }`, or a 400
naming the field that is wrong — a missing or non-boolean `helpful`, an empty
`intent`, an unparseable `timestamp`. `timestamp` accepts epoch milliseconds or
a date string, and a body that arrives as a raw string, from a client that sent
no `Content-Type`, is parsed rather than rejected.

There is no store behind it, so the vote goes to the function log. That is
where a first version of this would send it anyway, before anyone decides what
table it belongs in, and saying so is better than implying a database that is
not there.

It is fire-and-forget because the answer is already in `localStorage` by the
time the request goes out, and `localStorage` is what the UI reads back. A vote
that does not arrive costs nothing visible and is not retried — the same
bargain the read side makes. What travels is the mode key, `investigate_failures`,
not the sentence the operator typed: the vote is about the layout, so the free
text would be extra data for no extra answer.
