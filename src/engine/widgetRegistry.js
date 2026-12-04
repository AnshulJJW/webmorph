/**
 * WIDGET REGISTRY - configuration only, no React.
 *
 * Every widget in WebMorph is described here: what it is called, what it is
 * about (tags), how big it wants to be, and how important it is by default.
 *
 * Why keep this separate from the components in src/widgets/?
 * Because the layout engine needs to reason about widgets - sort them, resize
 * them, hide them - and it should be able to do that without importing a
 * single line of JSX. This file is plain data, so the engine stays testable and
 * the components stay about rendering.
 *
 * Fields
 *   id           unique key, also the localStorage key for pin/hide
 *   title        shown in the widget header
 *   tags         subject matter; used by the Why panel and the widget manager
 *   defaultSize  { cols: 1-12 } - a request, not a guarantee. The layout
 *                engine may override it for the device or the mode.
 *   priority     0-100 base importance. Higher sorts first.
 */

export const WIDGETS = {
  kpi_revenue: {
    id: 'kpi_revenue',
    title: 'Total revenue',
    tags: ['kpi', 'revenue', 'sales'],
    defaultSize: { cols: 3 },
    priority: 80,
  },
  kpi_transactions: {
    id: 'kpi_transactions',
    title: 'Transactions',
    tags: ['kpi', 'volume'],
    defaultSize: { cols: 3 },
    priority: 76,
  },
  kpi_success_rate: {
    id: 'kpi_success_rate',
    title: 'Success rate',
    tags: ['kpi', 'reliability'],
    defaultSize: { cols: 3 },
    priority: 78,
  },
  kpi_failed: {
    id: 'kpi_failed',
    title: 'Failed transactions',
    tags: ['kpi', 'failure', 'reliability'],
    defaultSize: { cols: 3 },
    priority: 74,
  },
  kpi_avg_ticket: {
    id: 'kpi_avg_ticket',
    title: 'Average ticket size',
    tags: ['kpi', 'revenue'],
    defaultSize: { cols: 3 },
    priority: 62,
  },

  chart_transactions_over_time: {
    id: 'chart_transactions_over_time',
    title: 'Transactions over time',
    tags: ['chart', 'volume', 'trend'],
    defaultSize: { cols: 8 },
    priority: 72,
  },
  chart_failures_by_reason: {
    id: 'chart_failures_by_reason',
    title: 'Failures by reason',
    tags: ['chart', 'failure'],
    defaultSize: { cols: 4 },
    priority: 70,
  },
  chart_failures_by_region: {
    id: 'chart_failures_by_region',
    title: 'Failures by region',
    tags: ['chart', 'failure', 'geography'],
    defaultSize: { cols: 4 },
    priority: 58,
  },
  chart_method_comparison: {
    id: 'chart_method_comparison',
    title: 'Payment method performance',
    tags: ['chart', 'comparison', 'method'],
    defaultSize: { cols: 4 },
    priority: 60,
  },

  table_failed_transactions: {
    id: 'table_failed_transactions',
    title: 'Failed transactions',
    tags: ['table', 'failure', 'detail'],
    defaultSize: { cols: 12 },
    priority: 68,
  },
  table_top_merchants: {
    id: 'table_top_merchants',
    title: 'Top merchants',
    tags: ['table', 'revenue', 'merchant'],
    defaultSize: { cols: 6 },
    priority: 56,
  },

  timeline_system_events: {
    id: 'timeline_system_events',
    title: 'Related system events',
    tags: ['timeline', 'events', 'failure'],
    defaultSize: { cols: 6 },
    priority: 64,
  },
  panel_root_cause: {
    id: 'panel_root_cause',
    title: 'Root cause summary',
    tags: ['analysis', 'failure'],
    defaultSize: { cols: 6 },
    priority: 82,
  },
  checklist_resolution: {
    id: 'checklist_resolution',
    title: 'Resolution checklist',
    tags: ['action', 'failure'],
    defaultSize: { cols: 6 },
    priority: 66,
  },
  panel_live_alerts: {
    id: 'panel_live_alerts',
    title: 'Live alerts',
    tags: ['alerts', 'events', 'urgent'],
    defaultSize: { cols: 4 },
    priority: 84,
  },
  board_method_comparison: {
    id: 'board_method_comparison',
    title: 'Method comparison board',
    tags: ['comparison', 'method', 'board'],
    defaultSize: { cols: 12 },
    priority: 86,
  },
  action_export_report: {
    id: 'action_export_report',
    title: 'Export report',
    tags: ['action', 'export'],
    defaultSize: { cols: 4 },
    priority: 50,
  },
};

/** Every widget id, in a stable order. */
export const WIDGET_IDS = Object.keys(WIDGETS);

export function getWidgetMeta(id) {
  return WIDGETS[id] || null;
}

/** All widgets carrying a given tag - used by the widget manager UI. */