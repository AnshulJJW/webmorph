import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

import AppHeader from './components/AppHeader';
import CommandBar from './components/CommandBar';
import ClarifyPrompt from './components/ClarifyPrompt';
import AppliedScope from './components/AppliedScope';
import ModeHeader from './components/ModeHeader';
import FilterBar from './components/FilterBar';
import FilterNotice from './components/FilterNotice';
import LayoutRenderer from './components/LayoutRenderer';
import InvestigationStepper from './components/InvestigationStepper';
import ExplainPanel from './components/ExplainPanel';
import FeedbackBar from './components/FeedbackBar';

import { DashboardProvider } from './hooks/useDashboard';
import usePreferences from './hooks/usePreferences';
import usePersistentState from './hooks/usePersistentState';
import useScreenWidth from './hooks/useScreenWidth';

import { detectIntent, intentFromChoice, INTENTS, INTENT_META } from './engine/intent';
import { buildLayout } from './engine/layout';
import { getTransactions, getEvents, getMeta, getDataOrigin } from './data/dataSource';
import { sendFeedback } from './data/feedback';
import {
  filterTransactions,
  detectRootCause,
  summarize,
  DEFAULT_FILTERS,
} from './utils/metrics';
import { STORE_KEYS } from './utils/storage';
import { formatNumber } from './utils/format';

/**
 * APP - the one place where everything is wired together.
 *
 * The data flow, top to bottom:
 *
 *   1. The operator types a request        -> CommandBar
 *   2. detectIntent() scores it            -> src/engine/intent.js
 *   3. Low confidence? ask instead of guess-> ClarifyPrompt
 *   4. buildLayout() plans the screen      -> src/engine/layout.js
 *   5. The plan plus the data go into context
 *   6. LayoutRenderer renders the widgets  -> src/components/LayoutRenderer.jsx
 *   7. Framer Motion animates the change
 *   8. ExplainPanel reports what happened
 *   9. FeedbackBar asks if it helped, and remembers the answer
 *
 * App holds state and passes it on. It contains no detection logic, no layout
 * maths and no chart code - all of that lives in the engines and the widgets.
 */
export default function App() {
  /* --- 1. State ------------------------------------------------------ */

  // The current intent result. The app opens on the overview, chosen rather
  // than detected, so confidence is 100 and nothing is guessed.
  const [intentResult, setIntentResult] = useState(() => intentFromChoice(INTENTS.OVERVIEW));

  // Set when the engine was not confident enough to act on its own.
  const [clarification, setClarification] = useState(null);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [explainOpen, setExplainOpen] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  // Remembered between visits.
  const [accessibility, setAccessibility] = usePersistentState(STORE_KEYS.accessibility, false);
  const [checklist, setChecklist] = usePersistentState(STORE_KEYS.checklist, {});
  const [feedback, setFeedback] = usePersistentState(STORE_KEYS.feedback, {});
  const [acknowledged, setAcknowledged] = usePersistentState('incident.ack.v1', null);

  const widgetPrefs = usePreferences();
  const screenWidth = useScreenWidth();

  /* --- 2. Accessibility and motion ----------------------------------- */

  // One class on <html> drives every accessibility style (see styles/index.css).
  useEffect(() => {
    document.documentElement.classList.toggle('a11y', accessibility);
  }, [accessibility]);

  // Respect the operating system's "reduce motion" setting, and switch
  // animation off in accessibility mode.
  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);
  const animate = !accessibility && !prefersReducedMotion;

  // Escape closes the explain panel. Clicking the backdrop already does, and a
  // panel you cannot dismiss from the keyboard is a trap for keyboard users.
  useEffect(() => {
    if (!explainOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setExplainOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [explainOpen]);

  /* --- 3. The layout ------------------------------------------------- */

  const layout = useMemo(
    () =>
      buildLayout({
        intentResult,
        screenWidth,
        accessibility,
        preferences: widgetPrefs.preferences,
        history: widgetPrefs.history,
      }),
    [intentResult, screenWidth, accessibility, widgetPrefs.preferences, widgetPrefs.history]
  );

  // Each mode starts from its own sensible filters: an investigation opens on
  // today, a sales report on the full week. Anything the operator named in the
  // sentence itself ("UPI", "in West") is applied on top and wins.
  useEffect(() => {
    setFilters({
      ...DEFAULT_FILTERS,
      ...(layout.defaults || {}),
      ...(intentResult.filters || {}),
    });
    // Keyed on the REQUEST, not the mode: two different sentences can share a
    // mode but ask for different slices. intentResult does not change on a
    // resize, so this still does not fire when the window is dragged.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intentResult]);

  /* --- 4. The data --------------------------------------------------- */

  // Asked for once, through the data source - swapping in a REST API is a
  // change to src/data/dataSource.js and nothing here.
  const transactions = getTransactions();
  const systemEvents = getEvents();
  const datasetMeta = getMeta();

  // Merchant names come from the data, so the sentence parser can recognise
  // one without a hardcoded list.
  const merchantNames = useMemo(() => {
    const names = new Set();
    for (const row of transactions) names.add(row.merchant);
    return [...names];
  }, []);

  const rows = useMemo(() => filterTransactions(transactions, filters), [filters]);
  const summary = useMemo(() => summarize(rows), [rows]);

  // The same slice WITHOUT the failure-reason filter. Filtering to one reason
  // leaves only failed rows, so a success rate computed on `rows` would always
  // read 0%. The success rate is asked of this set instead.
  const rowsAllReasons = useMemo(
    () => filterTransactions(transactions, { ...filters, reason: 'all' }),
    [filters]
  );

  // Root cause runs on the UNFILTERED week: a baseline that moved with the
  // filters would not be a baseline. The reason filter only chooses WHICH
  // failure is reported on, never what it is compared against.
  const rootCause = useMemo(
    () => detectRootCause(transactions, systemEvents, filters.reason === 'all' ? null : filters.reason),
    [filters.reason]
  );

  /* --- 5. Handlers --------------------------------------------------- */

  /** Switch the dashboard to a new intent result. */
  const applyIntent = (result) => {
    setClarification(null);
    const modeChanged = result.intent !== intentResult.intent;
    // Ask for feedback only on a real transformation, and only once per mode.
    setShowFeedback(modeChanged && !feedback[result.intent]);
    setIntentResult(result);
  };

  /** The operator typed a sentence. */
  const handleSubmit = (text) => {
    const result = detectIntent(text, merchantNames);
    if (result.needsClarification) {
      // Keep the current screen and ask, rather than acting on a guess.
      setClarification(result);
      return;
    }
    applyIntent(result);
  };

  const handlePickIntent = (intentId) => applyIntent(intentFromChoice(intentId));
  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    applyIntent(intentFromChoice(INTENTS.OVERVIEW));
  };

  const setFilter = (key, value) => setFilters((previous) => ({ ...previous, [key]: value }));
  const resetFilters = () => setFilters({ ...DEFAULT_FILTERS, ...(layout.defaults || {}) });

  const toggleStep = (key) =>
    setChecklist((previous) => ({ ...previous, [key]: !previous[key] }));

  const resetChecklist = (reason) =>
    setChecklist((previous) => {
      const next = { ...previous };
      for (const key of Object.keys(next)) {
        if (key.startsWith(reason + ':')) delete next[key];
      }
      return next;
    });

  const recordFeedback = (helpful) => {
    // One timestamp for both, so the local copy and the server agree.
    const at = Date.now();
    setFeedback((previous) => ({ ...previous, [layout.mode]: { helpful, at } }));
    sendFeedback(layout.mode, helpful, at);
  };

  /* --- 6. What every widget can see ---------------------------------- */

  const dashboard = {
    // data
    rows,
    rowsAllReasons,
    allTransactions: transactions,
    events: systemEvents,
    summary,
    rootCause,
    // filters
    filters,
    setFilter,
    resetFilters,
    // layout context
    layout,
    density: layout.density,
    dark: layout.shell === 'console',
    animate,
    // personalisation, always scoped to the current mode
    trackWidget: widgetPrefs.trackWidget,
    isPinned: (id) => widgetPrefs.forIntent(layout.mode).pinned.includes(id),
    togglePin: (id) => widgetPrefs.togglePin(layout.mode, id),
    hideWidget: (id) => widgetPrefs.hideWidget(layout.mode, id),
    showWidget: (id) => widgetPrefs.showWidget(layout.mode, id),
    // investigation + incident state
    checklist,
    toggleStep,
    resetChecklist,
    acknowledged,
    setAcknowledged,
    // navigation
    goToIntent: handlePickIntent,
  };

  /* --- 7. Render ----------------------------------------------------- */

  return (
    <DashboardProvider value={dashboard}>
      <div
        className={
          'min-h-screen ' + (layout.shell === 'console' ? 'console-scope' : 'bg-canvas')
        }
      >
        <AppHeader
          layout={layout}
          accessibility={accessibility}
          onToggleAccessibility={() => setAccessibility((value) => !value)}
          onOpenExplain={() => setExplainOpen(true)}
          onReset={handleReset}
        />

        <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
          <div className="card p-3.5">
            <CommandBar
              onSubmit={handleSubmit}
              onPickIntent={handlePickIntent}
              activeIntent={layout.mode}
              lastQuery={intentResult.source === 'text' ? intentResult.query : null}
            />

            <AppliedScope
              matched={intentResult.entities ? intentResult.entities.matched : []}
              filters={filters}
              onClear={(key) => setFilter(key, key === 'range' ? DEFAULT_FILTERS.range : 'all')}
            />
          </div>

          {clarification ? (
            <ClarifyPrompt
              result={clarification}
              onPick={handlePickIntent}
              onDismiss={() => setClarification(null)}
            />
          ) : null}

          <ModeHeader />

          <FilterBar />

          <FilterNotice />

          {showFeedback ? (
            <FeedbackBar
              modeLabel={INTENT_META[layout.mode].label}
              onVote={recordFeedback}
              onDismiss={() => setShowFeedback(false)}
            />
          ) : null}

          {/* The investigation is a sequence, so it gets a stepper; every other
              mode renders its sections directly. */}
          {layout.kind === 'steps' ? (
            <InvestigationStepper />
          ) : (
            <LayoutRenderer sections={layout.sections} />
          )}

          <footer className="border-t border-border pt-4 pb-2 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-tiny text-ink-faint">
              {formatNumber(datasetMeta.transactionCount)} transactions and{' '}
              {formatNumber(datasetMeta.eventCount)} system events,{' '}
              {/* Say which source actually answered, so the claim is checkable
                  on screen rather than only in the README. */}
              {getDataOrigin() === 'api'
                ? 'served by /api/data'
                : 'from the bundled fallback copy'}
              . Explainable rule-based engine. Serverless API on Vercel.
            </p>
            <p className="text-tiny text-ink-faint">
              {layout.visibleCount} of {layout.explain.totalWidgets} widgets on screen &middot;{' '}
              {layout.device} &middot; {layout.density}
            </p>
          </footer>
        </main>

        {/* The explainability panel slides in over the page. */}
        <AnimatePresence>
          {explainOpen ? (
            <>
              <motion.div
                className="fixed inset-0 z-30 bg-ink/20"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setExplainOpen(false)}
              />
              <ExplainPanel
                onClose={() => setExplainOpen(false)}
                intentResult={intentResult}
              />
            </>
          ) : null}
        </AnimatePresence>
      </div>
    </DashboardProvider>
  );
}
