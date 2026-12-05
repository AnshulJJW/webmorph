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
headline figures (₹10.99L revenue, 556 transactions, 80.6% success rate, 85
failed, ₹2,453 average ticket), a volume trend, live alerts, failure
breakdowns by reason and region, and top merchants.

Volume is **up 75.8% today** while revenue is only **up 29.1%** and the success
rate is **down 23.1 points**. That gap is the whole story of this dataset, and
the rest of the walkthrough is about finding it.

This is the "show everyone the same grid" dashboard that the rest of the
walkthrough moves away from.

---

## Type: `failed UPI payments in West today`

Start here, because this one sentence does two jobs at once.

**The task.** "failed" scores for the investigation, so the page becomes the
four-step investigation workspace.

**The scope.** `UPI`, `West` and `today` are not keywords about *what kind of
screen* — they are about *which rows*. `src/engine/entities.js` pulls them out
and they are applied as real filters: the method dropdown reads **UPI**, the
region dropdown reads **West**, the range is **Today**, and the row counter
drops from 556 to **27 of 556 transactions**.

Under the command bar you will see three removable chips:

> Applied from your request   `UPI ×`   `West ×`   `Today ×`

Click **`West ×`**. The chip disappears, the region dropdown returns to *All
regions*, and the page widens to 65 rows — immediately, with nothing re-typed.
That matters: the app inferred something, it showed you exactly what it
inferred, and it let you undo it.

Open **Why this layout?** and the same three values are listed under *Filters
applied from your request*, next to the keywords that chose the layout.

*Code: `extractEntities()` in `src/engine/entities.js`,
`src/components/AppliedScope.jsx` for the chips.*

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

> Gateway timeout — **27 failures today against a baseline of 1.2 per day**
> (23.1×), 71% of today's failures, ₹53,449 at risk, concentrated between
> 09:23 and 13:05.

It then looks for platform events whose `relatedFailureReason` matches, and
surfaces **Bank API latency spike (p95 > 6s)** as the suspected cause, with 10
linked events behind it.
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
**not** open the investigation workspace. The phrase **"is down"** describes the
state of the system, so it is scored as incident evidence and outweighs the
single investigation verb. *"urgently"* does something different again — it only
switches the layout to high density.

To see that those really are two separate axes, type
**`urgent: card declined in North`**. The urgency badge appears and the page is
compact, but it stays an **investigation**, scoped to card and North — because
"urgent" says *how fast*, not *what*.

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

| | Card | Wallet | Netbanking | UPI |
|---|---|---|---|---|
| Success rate | 87.0% | 84.1% | 78.4% | 76.1% |

UPI is last, which is the incident showing through: the bank API sits behind
UPI and netbanking, so those are the channels it dragged down.

The columns are sorted best-first, so rank is already carried by position. What
position cannot show is the size of the gap, so each column states its own
distance from the leader — "10.9 points behind Card".

Note what the app did **not** do here. "UPI" and "card" are in the sentence,
but a comparison is *about* the methods, so filtering to one of them would
collapse the board to a single column. `src/engine/intent.js` drops the method
filter in comparison mode — the row counter still reads 556 of 556.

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
- **Name a merchant**: `failures for Saffron Eats` sets the merchant filter from
  the sentence, matched against the names actually in the data.
- **Resize to 1024px**: the KPI row stays on one line and no widget is left
  alone on a row with a gap beside it.

---

## Checking the logic

```
npm run check
```

81 assertions over intent detection, entity extraction, the layout engine and
the CSV builder, in plain Node with no test framework — `src/engine/` and `src/utils/` never import
React, which is what makes that possible.
