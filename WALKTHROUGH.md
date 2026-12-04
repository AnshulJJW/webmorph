# Walkthrough

A guided tour you can run yourself in a few minutes. Each section gives you a
sentence to type, what changes on screen, and why the app made that choice.

The dataset is generated from a fixed seed and bundled with the app, so the
figures below are the ones you will see. Nothing is fetched and nothing is
random between runs.

```
npm install
npm run dev        # http://localhost:5173
```

Press **Reset** in the header at any point to return to the overview.

---

## Start: the overview

With no request typed, the app opens on a general operations view: five
headline figures (₹19.68L revenue, 500 transactions, 81.6% success rate, 79
failed, ₹4,823 average ticket), a volume trend, live alerts, failure
breakdowns by reason and region, and top merchants.

This is the "show everyone the same grid" dashboard that the rest of the
walkthrough moves away from.

---

## Type: `Investigate failed transactions`

**What changes.** Revenue, merchants and average ticket disappear — they are
not evidence. In their place the page becomes a **four-step investigation**:
Failed transactions → Root cause → Related system events → Resolution, with a
stepper and Back/Next. A failure-reason filter appears, and the date range
switches to **Today**, because an investigation is about what is happening now.

**Step 2, Root cause,** is where the analysis is. The app counts today's
failures per reason, divides the previous six days by six for a baseline, and
takes the reason with the biggest absolute increase:

> Gateway timeout — **16 failures today against a baseline of 1.5 per day**
> (10.7×), 53% of today's failures, ₹54,725 at risk, concentrated between
> 09:34 and 13:10.

It then looks for platform events whose `relatedFailureReason` matches, and
surfaces **Bank API latency** as the suspected cause, with 11 linked events.
That link is the whole point of the dataset: it is what connects *"payments
are timing out"* to *"the bank API got slow"*.

**Step 4, Resolution,** is a checklist that depends on the reason found. A
gateway timeout gets infrastructure steps; an insufficient-funds spike gets a
different list, including "no infrastructure action needed". Ticks are saved to
`localStorage`, so the checklist survives a reload.

*Code: `detectRootCause` and `resolutionSteps` in `src/utils/metrics.js`.*

---

## Type: `Generate a sales report`

**What changes.** Same data, same app, a different kind of document. The page
gets a report masthead rather than a dashboard header. Revenue becomes the
hero figure, twice the width of its neighbours — the same `KpiRevenue`
component, rendered with `variant="hero"` because the blueprint asked for it.
Every failure widget is gone, and a merchant filter appears.

In the **Export report** card, **Transactions** downloads a real CSV of the
current selection, built in the browser with a `Blob` — no server involved.

---

## Type: `The payment gateway is down, investigate urgently`

**What changes.** The whole shell turns dark and compact: a severity band at
the top, live alerts first, compact KPIs, root cause and timeline side by side.

Worth noticing: that sentence contains the word *investigate*, but it does
**not** open the investigation workspace. Urgency is scored on a separate axis
from intent — "down" and "urgently" push the incident intent ahead and switch
the layout to high density.

The quick actions do real work. **Copy summary** puts a plain-text incident
summary with the real figures on the clipboard, **Acknowledge** records a
timestamp, and **Export failures** downloads a CSV.

*The dark theme is one wrapper class, `.console-scope` in
`src/styles/index.css`, which re-themes every card, table and button. No widget
knows a dark mode exists.*

---

## Type: `Compare UPI and card performance`

**What changes.** A comparison board: four columns with identical metrics in
identical positions, so the eye reads straight across rather than hunting.

| | UPI | Netbanking | Card | Wallet |
|---|---|---|---|---|
| Success rate | 84.0% | 80.9% | 79.2% | 77.1% |

The columns are sorted best-first, so rank is already carried by position. What
position cannot show is the size of the gap, so each column states its own
distance from the leader — "3.1 points behind UPI".

Below the board, the per-method trend is drawn as four small charts on a shared
scale rather than four coloured lines in one chart. Each column is also a
filter: click UPI and the whole page narrows to UPI.

---

## When the app is not sure

Type `card issues`.

Confidence comes out at **40%**, below the 55% threshold, because "card" points
at comparison and "issue" points at investigation. Rather than guess and throw
away the screen you are looking at, the app keeps the current layout and offers
the two highest-scoring options as buttons.

Type `asdf qwerty` and confidence is 0%, so it offers all five modes instead of
inventing an answer.

This is deliberate. A wrong guess costs the user more than a question does.

---

## Why this layout?

The button in the header opens a readout of the engine's own decisions: the
detected intent, the confidence score and how it was reached, which keywords
matched and what each was worth, whether urgency was detected, the device class
and width, the accessibility state, which widgets were promoted and why, which
were left out and why, and a numbered list of the rules applied.

The panel reads from the same object the renderer uses, so it cannot describe a
layout other than the one on screen.

---

## Also worth trying

- **Pin a widget.** It jumps to the top of its section, and the pin is saved
  for that mode only — pinning in the incident console does not move it in the
  sales report.
- **Accessibility** in the header: larger type, stronger contrast, fewer
  widgets at once, motion off.
- **Narrow the window** to phone width: single column, fewer widgets, no
  horizontal scrolling.
- **Click a bar** in any failure chart to filter the whole page by it.

---

## Checking the logic

```
npm run check
```

51 assertions over intent detection, the layout engine and the CSV builder, in
plain Node with no test framework — `src/engine/` and `src/utils/` never import
React, which is what makes that possible.
