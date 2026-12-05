/**
 * DYNAMIC LAYOUT ENGINE
 *
 * This is the most important file in WebMorph. It answers one question:
 *
 *   "Given what the operator wants to do, what should the screen look like?"
 *
 * Input  (all plain data, no React):
 *   intentResult   from src/engine/intent.js
 *   screenWidth    window.innerWidth
 *   accessibility  boolean, from the accessibility toggle
 *   preferences    { [intent]: { pinned: [], hidden: [] } } from localStorage
 *   history        { [widgetId]: clickCount } from localStorage
 *
 * Output: a `layout` object the renderer can follow literally - which sections
 * exist, which widgets go in them, in what order, how wide, how dense, plus a
 * list of plain-English rules explaining every decision (that list is what the
 * "Why this layout?" panel displays).
 *
 * The important idea: each intent has its own BLUEPRINT - a different set of
 * sections, in a different structure. Investigation mode is a four-step
 * workspace; comparison mode is a board; the incident console is a dark,
 * compact triage screen. They are not the overview with cards hidden.
 */

import { WIDGETS, WIDGET_IDS, getWidgetMeta } from './widgetRegistry.js';
import { INTENTS, INTENT_META } from './intent.js';

/* ------------------------------------------------------------------ */
/* Device                                                             */
/* ------------------------------------------------------------------ */

const BREAKPOINTS = { mobile: 768, desktop: 1200 };

/** Three buckets is enough; more would be hard to reason about. */
function deviceClass(width) {
  if (width < BREAKPOINTS.mobile) return 'mobile';
  if (width < BREAKPOINTS.desktop) return 'tablet';
  return 'desktop';
}

/* ------------------------------------------------------------------ */
/* Blueprints - one per intent                                        */
/* ------------------------------------------------------------------ */

/**
 * Small helper so the blueprints below stay readable.
 * @param id       widget id from the registry
 * @param cols     requested width, out of 12
 * @param priority layout order inside its section (higher = earlier)
 * @param variant  optional presentation hint passed to the widget as a prop
 */
function w(id, cols, priority, variant) {
  return { id, cols, priority, variant };
}

const BLUEPRINTS = {
  /* --- A. Overview: a balanced operational dashboard ---------------- */
  [INTENTS.OVERVIEW]: {
    kind: 'sections',
    shell: 'standard',
    title: 'Operations overview',
    subtitle: 'Volume, revenue and reliability across the last 7 days',
    filters: ['range', 'method', 'region', 'status'],
    sections: [
      {
        id: 'kpis',
        kind: 'strip',
        widgets: [
          // Revenue is the headline: wider, and rendered one step larger.
          w('kpi_revenue', 4, 95, 'hero'),
          w('kpi_transactions', 2, 94),
          w('kpi_success_rate', 2, 93),
          w('kpi_failed', 2, 92),
          w('kpi_avg_ticket', 2, 91),
        ],
      },
      {
        id: 'main',
        kind: 'grid',
        widgets: [
          w('chart_transactions_over_time', 8, 90),
          w('panel_live_alerts', 4, 88),
          w('chart_failures_by_reason', 4, 80),
          w('chart_failures_by_region', 4, 78),
          w('chart_method_comparison', 4, 76),
          w('table_top_merchants', 7, 70),
          w('timeline_system_events', 5, 68),
          w('table_failed_transactions', 12, 60),
        ],
      },
    ],
  },

  /* --- B. Investigate failures: a four-step workspace --------------- */
  [INTENTS.INVESTIGATE_FAILURES]: {
    kind: 'steps',
    shell: 'investigation',
    title: 'Failure investigation',
    subtitle: 'Symptom, cause, evidence, fix',
    filters: ['range', 'method', 'region', 'reason'],
    // An investigation is about what is happening NOW, so it opens on today.
    defaults: { range: 'today' },
    steps: [
      {
        id: 'symptom',
        title: 'Failed transactions',
        hint: 'Start with the symptom: how many payments failed, and which kind.',
        sections: [
          {
            id: 'step1-kpis',
            kind: 'strip',
            widgets: [
              w('kpi_failed', 3, 95),
              w('kpi_success_rate', 3, 94),
              w('kpi_transactions', 3, 93),
            ],
          },
          {
            id: 'step1-main',
            kind: 'grid',
            widgets: [
              w('chart_failures_by_reason', 5, 90),
              w('chart_transactions_over_time', 7, 88),
              w('table_failed_transactions', 12, 80),
            ],
          },
        ],
      },
      {
        id: 'cause',
        title: 'Root cause',
        hint: 'Compare today against a normal day to find what is abnormal.',
        sections: [
          {
            id: 'step2-main',
            kind: 'grid',
            widgets: [
              w('panel_root_cause', 12, 95, 'full'),
              w('chart_failures_by_reason', 6, 85),
              w('chart_failures_by_region', 6, 84),
            ],
          },
        ],
      },
      {
        id: 'evidence',
        title: 'Related system events',
        hint: 'Check what the platform was doing while the failures happened.',
        sections: [
          {
            id: 'step3-main',
            kind: 'grid',
            widgets: [
              w('timeline_system_events', 7, 95, 'full'),
              w('chart_transactions_over_time', 5, 85),
            ],
          },
        ],
      },
      {
        id: 'resolution',
        title: 'Resolution',
        hint: 'Work the checklist, then export the evidence for the postmortem.',
        sections: [
          {
            id: 'step4-main',
            kind: 'grid',
            widgets: [
              w('checklist_resolution', 7, 95),
              w('panel_root_cause', 5, 88, 'compact'),
              w('action_export_report', 12, 70),
            ],
          },
        ],
      },
    ],
  },

  /* --- C. Sales report: a printable-looking report ------------------ */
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
      {
        id: 'report',
        kind: 'grid',
        widgets: [
          w('chart_transactions_over_time', 12, 90, 'revenue'),
          w('table_top_merchants', 7, 85),
          w('chart_method_comparison', 5, 84, 'revenue'),
          w('action_export_report', 12, 70, 'wide'),
        ],
      },
    ],
  },

  /* --- D. Urgent incident: dark, dense triage console --------------- */
  [INTENTS.URGENT_INCIDENT]: {
    kind: 'sections',
    shell: 'console',
    title: 'Incident console',
    subtitle: 'Live triage - highest severity first',
    filters: ['range', 'method'],
    defaults: { range: 'today' },
    sections: [
      {
        id: 'alerts',
        kind: 'grid',
        widgets: [w('panel_live_alerts', 12, 99, 'wide')],
      },
      {
        id: 'pulse',
        kind: 'strip',
        widgets: [
          w('kpi_failed', 3, 98),
          w('kpi_success_rate', 3, 97),
          w('kpi_transactions', 3, 96),
        ],
      },
      {
        id: 'triage',
        kind: 'grid',
        widgets: [
          w('panel_root_cause', 7, 92, 'compact'),
          w('timeline_system_events', 5, 90, 'compact'),
          w('table_failed_transactions', 12, 85, 'compact'),
        ],
      },
    ],
  },

  /* --- E. Compare methods: a side-by-side board -------------------- */
  [INTENTS.COMPARE_METHODS]: {
    kind: 'sections',
    shell: 'comparison',
    title: 'Payment method comparison',
    subtitle: 'UPI, card, netbanking and wallet, measured the same way',
    filters: ['range', 'region', 'merchant', 'status'],
    sections: [
      {
        id: 'board',
        kind: 'grid',
        widgets: [w('board_method_comparison', 12, 99)],
      },
      {
        id: 'detail',
        kind: 'grid',
        widgets: [
          w('chart_method_comparison', 6, 92),
          w('chart_transactions_over_time', 6, 90, 'byMethod'),
          w('chart_failures_by_reason', 6, 84),
          w('table_top_merchants', 6, 82),
        ],
      },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* Tuning constants                                                   */
/* ------------------------------------------------------------------ */

/** Pinning should clearly beat the designed order, so the boost is large. */
const PIN_BOOST = 60;
/** The grid is 12 columns wide, the same number the renderer uses. */
const GRID_COLUMNS = 12;

/** Habit should only nudge, never take over. One point per click, max 6. */
const HISTORY_BOOST_MAX = 6;

/** How many widgets a section may show, by context. */
function capsFor(device, accessibility, isStepMode) {
  if (accessibility) return { strip: 3, grid: isStepMode ? 2 : 4 };
  if (device === 'mobile') return { strip: 4, grid: isStepMode ? 2 : 5 };
  return { strip: Infinity, grid: Infinity };
}

/** Narrow screens get one column; tablets and accessibility mode get wider cards. */
function resolveCols(cols, device, accessibility) {
  if (device === 'mobile') return 12;
  if (device === 'tablet') return Math.min(12, Math.max(6, cols));
  if (accessibility) return Math.min(12, Math.max(6, cols));
  return cols;
}

/**
 * Widen a widget that ends up alone on its row to the full 12 columns.
 *
 * The blueprints give each widget the width that suits it (a chart 8, a table
 * 7), but after sorting and trimming those widths rarely add up to exactly 12.
 * A row holding one 7-column widget leaves a 5-column hole beside it, which
 * reads as a rendering bug rather than a design. Stretching the lone widget
 * costs nothing and removes every gap.
 *
 * Mutates the array it is given; called once per grid section.
 */
function fillRowGaps(widgets) {
  let rowStart = 0;
  let used = 0;

  for (let i = 0; i < widgets.length; i++) {
    // This widget does not fit on the current row, so a new row starts here.
    if (used + widgets[i].cols > GRID_COLUMNS) {
      if (i - rowStart === 1) widgets[rowStart].cols = GRID_COLUMNS;
      rowStart = i;
      used = 0;
    }
    used += widgets[i].cols;
  }

  // The last row never triggered the check above.
  if (widgets.length - rowStart === 1) widgets[rowStart].cols = GRID_COLUMNS;
}

/* ------------------------------------------------------------------ */
/* The main function                                                  */
/* ------------------------------------------------------------------ */

/**
 * Build the layout for the current situation.
 * Returns a plain object - see the shape at the bottom of this function.
 */
export function buildLayout({
  intentResult,
  screenWidth = 1440,
  accessibility = false,
  preferences = {},
  history = {},
}) {
  const intent = intentResult && BLUEPRINTS[intentResult.intent]
    ? intentResult.intent
    : INTENTS.OVERVIEW;

  const blueprint = BLUEPRINTS[intent];
  const device = deviceClass(screenWidth);
  const urgent = Boolean(intentResult && intentResult.urgent);
  const isStepMode = blueprint.kind === 'steps';

  // Preferences are stored per intent: pinning a widget while investigating
  // failures must not change the sales report.
  const intentPrefs = preferences[intent] || { pinned: [], hidden: [] };
  const pinned = intentPrefs.pinned || [];
  const hidden = intentPrefs.hidden || [];

  /* --- Density ------------------------------------------------------- */
  // Accessibility wins over urgency: a user who needs larger text needs it
  // during an incident too.
  let density = 'normal';
  if (accessibility) density = 'comfortable';
  else if (urgent || blueprint.shell === 'console') density = 'compact';

  const caps = capsFor(device, accessibility, isStepMode);
  const rules = [];
  const promotedLog = [];
  const hiddenLog = [];
  const usedIds = new Set();

  rules.push(
    'Intent "' +
      INTENT_META[intent].label +
      '"' +
      (intentResult ? ' (confidence ' + intentResult.confidence + '%)' : '') +
      ' selected the "' +
      blueprint.title +
      '" blueprint.'
  );

  if (urgent) {
    rules.push(
      'Urgency words (' +
        (intentResult.urgencyKeywords || []).join(', ') +
        ') switched the layout to high-density mode.'
    );
  }

  if (device === 'mobile') {
    rules.push(
      'Screen width ' +
        screenWidth +
        'px is below ' +
        BREAKPOINTS.mobile +
        'px, so every widget is full width and each section keeps only its most important widgets.'
    );
  } else if (device === 'tablet') {
    rules.push(
      'Screen width ' + screenWidth + 'px is a medium screen, so narrow widgets were widened to half the grid.'
    );
  }

  if (accessibility) {
    rules.push(
      'Accessibility mode is on: larger text, stronger contrast, wider cards and fewer widgets per section.'
    );
  }

  /**
   * Turn one blueprint entry into a resolved widget, applying preferences,
   * history and device rules. Returns null if the widget must not be shown.
   */
  function resolveWidget(entry, sectionKind) {
    const meta = getWidgetMeta(entry.id);
    if (!meta) return null;

    if (hidden.includes(entry.id)) {
      // `restorable` lets the Why panel offer a "show again" button.
      hiddenLog.push({
        id: entry.id,
        title: meta.title,
        why: 'You hid it for this intent',
        restorable: true,
      });
      return null;
    }

    let priority = entry.priority !== undefined ? entry.priority : meta.priority;
    const boosts = [];

    if (pinned.includes(entry.id)) {
      priority += PIN_BOOST;
      boosts.push({ kind: 'pin', amount: PIN_BOOST, label: 'Pinned by you' });
    }

    const clicks = history[entry.id] || 0;
    if (clicks > 0) {
      const boost = Math.min(clicks, HISTORY_BOOST_MAX);
      priority += boost;
      boosts.push({
        kind: 'history',
        amount: boost,
        label: 'Used ' + clicks + ' time' + (clicks === 1 ? '' : 's'),
      });
    }

    // Urgency lifts anything tagged "urgent" (today: the alerts panel) so it
    // appears first even in a mode that normally buries it.
    if (urgent && meta.tags.includes('urgent')) {
      priority += 20;
      boosts.push({ kind: 'urgency', amount: 20, label: 'Urgent request' });
    }

    return {
      id: entry.id,
      title: meta.title,
      cols: resolveCols(entry.cols || meta.defaultSize.cols, device, accessibility),
      variant: entry.variant || 'default',
      priority,
      basePriority: entry.priority !== undefined ? entry.priority : meta.priority,
      pinned: pinned.includes(entry.id),
      boosts,
      sectionKind,
    };
  }

  /** Resolve, sort and trim one section. */
  function resolveSection(section) {
    const resolved = [];
    for (const entry of section.widgets) {
      const widget = resolveWidget(entry, section.kind);
      if (widget) resolved.push(widget);
    }

    // Sort by priority. This single line is what makes pinning and habit
    // visibly change the page.
    resolved.sort((a, b) => b.priority - a.priority);

    // Record anything that moved up relative to the designed order.
    for (let index = 0; index < resolved.length; index++) {
      const widget = resolved[index];
      if (widget.boosts.length > 0) {
        promotedLog.push({
          id: widget.id,
          title: widget.title,
          why: widget.boosts.map((boost) => boost.label).join(', '),
          position: index + 1,
        });
      }
      usedIds.add(widget.id);
    }

    const cap = section.kind === 'strip' ? caps.strip : caps.grid;
    let visible = resolved;

    if (resolved.length > cap) {
      visible = resolved.slice(0, cap);
      for (const widget of resolved.slice(cap)) {
        hiddenLog.push({
          id: widget.id,
          title: widget.title,
          why:
            accessibility && device !== 'mobile'
              ? 'Accessibility mode shows fewer widgets at once'
              : 'Lower priority on a ' + device + ' screen',
        });
      }
    }

    if (section.kind === 'grid') fillRowGaps(visible);

    return { id: section.id, kind: section.kind, title: section.title, widgets: visible };
  }

  /* --- Build the sections (or the steps) ----------------------------- */
  let sections = [];
  let steps = null;

  if (isStepMode) {
    steps = blueprint.steps.map((step) => ({
      id: step.id,
      title: step.title,
      hint: step.hint,
      sections: step.sections.map(resolveSection),
    }));
  } else {
    sections = blueprint.sections.map(resolveSection);
  }

  /* --- Pinned widgets that this blueprint does not include ----------- */
  // A pin should be able to ADD a widget, not only move one. Those extras go
  // into the last grid section of the current view.
  const extras = pinned.filter((id) => WIDGETS[id] && !usedIds.has(id) && !hidden.includes(id));

  if (extras.length > 0) {
    const targetSections = isStepMode
      ? steps[steps.length - 1].sections
      : sections;
    const gridSection = [...targetSections].reverse().find((section) => section.kind === 'grid');

    if (gridSection) {
      for (const id of extras) {
        const meta = getWidgetMeta(id);
        // A pin means "this matters to me", so it goes to the front.
        gridSection.widgets.unshift({
          id,
          title: meta.title,
          cols: resolveCols(6, device, accessibility),
          variant: 'default',
          priority: 100,
          basePriority: meta.priority,
          pinned: true,
          boosts: [{ kind: 'pin', amount: PIN_BOOST, label: 'Pinned by you' }],
          sectionKind: 'grid',
        });
        usedIds.add(id);
        rules.push('"' + meta.title + '" is pinned, so it was added to this layout even though the blueprint does not include it.');
      }
    }
  }

  /* --- Everything the blueprint simply does not need ----------------- */
  const notRelevant = WIDGET_IDS.filter(
    (id) => !usedIds.has(id) && !hiddenLog.some((entry) => entry.id === id)
  );

  for (const id of notRelevant) {
    hiddenLog.push({
      id,
      title: WIDGETS[id].title,
      why: 'Not relevant to the "' + INTENT_META[intent].label + '" intent',
    });
  }

  if (notRelevant.length > 0) {
    rules.push(
      notRelevant.length +
        ' of ' +
        WIDGET_IDS.length +
        ' widgets were left out because they do not help with this intent.'
    );
  }

  if (promotedLog.length > 0) {
    rules.push(
      'Personalisation moved ' +
        promotedLog.length +
        (promotedLog.length === 1 ? ' widget up: ' : ' widgets up: ') +
        promotedLog.map((entry) => entry.title).join(', ') +
        '.'
    );
  }

  const visibleCount = isStepMode
    ? steps.reduce(
        (total, step) =>
          total + step.sections.reduce((inner, section) => inner + section.widgets.length, 0),
        0
      )
    : sections.reduce((total, section) => total + section.widgets.length, 0);

  return {
    intent,
    mode: intent,
    kind: blueprint.kind,
    shell: blueprint.shell,
    title: blueprint.title,
    subtitle: blueprint.subtitle,
    filters: blueprint.filters,
    // Filter values this mode should start from (see App.jsx).
    defaults: blueprint.defaults || {},
    density,
    device,
    screenWidth,
    accessibility,
    urgent,
    sections,
    steps,
    visibleCount,
    // Everything the "Why this layout?" panel needs.
    explain: {
      intent,
      intentLabel: INTENT_META[intent].label,
      confidence: intentResult ? intentResult.confidence : 100,
      matchedKeywords: intentResult ? intentResult.matchedKeywords : [],
      urgencyKeywords: intentResult ? intentResult.urgencyKeywords : [],
      urgent,
      device,
      screenWidth,
      accessibility,
      density,
      promoted: promotedLog,
      hidden: hiddenLog,
      rules,
      visibleCount,
      totalWidgets: WIDGET_IDS.length,
    },
  };
}
