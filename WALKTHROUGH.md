# WALKTHROUGH — three minutes

A guided tour of the five modes, in the order that makes the product make
sense. It fits comfortably in three minutes. Figures below are
from the bundled dataset, which is generated from a fixed seed, so they do not
drift between runs.

**Before you start:** `npm run dev`, open http://localhost:5173, and click
**Reset** so you begin on the overview. (If you have been clicking around,
clear site data so pins and hidden widgets do not surprise you.)

---

## 0:00 — The premise (20 seconds)

> "This is WebMorph, a payments operations dashboard. The problem statement was
> interfaces that reconfigure around user intent. Most dashboards show everyone
> the same grid and let them hunt. WebMorph asks what you're here to do, and
> rebuilds the screen around that answer. Everything happens in the browser —
> no backend, no AI API. The detection is a rule-based keyword engine I can
> walk you through line by line."

**On screen:** the overview — five KPIs (₹19.68L revenue, 500 transactions,
81.6% success, 79 failed, ₹4,823 average ticket), trend, live alerts, failure
breakdowns, merchants. *(On a narrow window you will see four KPIs, not five —
that is the mobile cap in the layout engine doing its job.)*

---

## 0:20 — Scenario 1: Investigate (40 seconds)

**Type:** `Investigate failed transactions`

> "One sentence, and the dashboard is no longer a dashboard."

**Point out, in this order:**

1. **The structure changed.** Revenue, merchants and average ticket are gone.
   In their place is a **four-step investigation**: Failed transactions → Root
   cause → Related system events → Resolution, with a stepper and Back/Next.
2. **The filters changed.** A failure-reason filter appeared, and the range
   switched to **Today** — an investigation is about what is happening now.
3. **Step 2 — Root cause.** Click it.
   > "The app compared today against the previous six days and found
   > **gateway timeout failures are 16 today against a baseline of 1.5 a day —
   > 10.7×**, 53% of today's failures, ₹54,725 at risk, between 09:34 and 13:10.
   > The suspected cause it links to is a platform event called **Bank API
   > latency**. None of that is hardcoded — it compares the actual data."
4. **Step 3 — Related system events.** Click it.
   > "Linked events are pulled to the top, sit on a raised row, and the
   > heading counts them. This is the connection between 'payments are timing
   > out' and 'the bank API got slow'."
5. **Step 4 — Resolution.** Click it.
   > "A playbook specific to *this* failure reason — a gateway timeout gets
   > infrastructure steps; an insufficient-funds spike would get different ones.
   > The ticks are saved, and the evidence exports to CSV."

---

## 1:00 — Scenario 2: Sales report (30 seconds)

**Type:** `Generate a sales report`

> "Same data, same app, a completely different document."

**Point out:**
- A **report masthead** — generated-at, currency, success rate — not a dashboard header.
- The revenue figure is now the **hero number**, twice the width of its neighbours.
  *(Same `KpiRevenue` component; the layout engine passed it `variant="hero"`.)*
- Every failure widget is gone; a **merchant filter** has appeared.
- In the **Export report** card, click **Transactions**. A real CSV of the
  current selection downloads, built entirely in the browser, and the card
  confirms it: *"Exported 500 transactions to webmorph-transactions-….csv"*.

---

## 1:30 — Scenario 3: Urgent incident (35 seconds)

**Type:** `The payment gateway is down, investigate urgently`

> "Note this sentence contains the word 'investigate' — but it does not open the
> investigation workspace."

**Point out:**
- **The whole shell turns dark and compact.** Severity band at the top, live
  alerts first, compact KPIs, root cause and timeline side by side.
- **Why incident and not investigation:** urgency is scored separately.
  "down" and "urgently" added points to the incident intent and switched the
  layout to high density. Open **"Why this layout?"** and show the detected
  urgency words.
- **The quick actions are real.** Click **Copy summary** — a plain-text incident
  summary with the real numbers goes to the clipboard. **Acknowledge** records a
  timestamp. **Export failures** downloads a CSV. No fake buttons.

---

## 2:05 — Scenario 4: Compare methods (25 seconds)

**Type:** `Compare UPI and card performance`

**Point out:**
- A **comparison board**: four columns, identical metrics in identical positions,
  so your eye reads straight across — UPI 84.0%, netbanking 80.9%, card 79.2%,
  wallet 77.1%. The columns are sorted best-first, so each one states the gap
  instead: "3.1 points behind UPI".
- Below it, **four small multiples** — one trend per method on the same scale,
  instead of four coloured lines fighting in one chart.
- Each column is a filter: click UPI and the whole dashboard narrows to UPI.

---

## 2:30 — Scenario 5: Explainability, personalisation, accessibility (25 seconds)

**Open "Why this layout?"**

> "Every transformation is explainable. Detected intent, the confidence score
> and how it was reached, the keywords that matched, whether urgency was
> detected, the device class and width, accessibility state, which widgets were
> promoted and why, which were left out and why, and the numbered list of rules
> the engine applied. The panel is a readout of the engine's own decisions, so
> it can't disagree with what you're looking at."

**Then, quickly:**
- **Pin** a widget — it jumps to the top of its section, and the pin is saved
  *for that mode only*.
- **Accessibility** — larger type, stronger contrast, fewer widgets at once,
  motion off.
- **Narrow the window** — single column, collapsed header, fewer widgets, no
  horizontal scroll.

---

## 2:55 — Close (5 seconds)

> "Five modes, seventeen widgets, one rule-based engine, no backend —
> and `npm run check` runs 51 assertions over the detection logic, the layout
> decisions and the CSV export."

---

## If you are asked to prove it is not scripted

Type something the engine should *refuse* to guess at:

**Type:** `card issues`

> "40% confidence — below the 55% threshold. It matched 'card' for comparison
> and 'issue' for investigation, and it's not confident enough to throw my
> screen away. So it keeps the current layout and asks."

Then type nonsense — `asdf qwerty` — and it offers all five modes instead of
inventing an answer.
