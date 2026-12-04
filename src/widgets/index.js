/**
 * Widget id -> React component.
 *
 * This map is the bridge between the layout engine (which only knows ids) and
 * the UI (which needs components). LayoutRenderer looks a component up here and
 * renders it - that is what "dynamic component rendering" means in WebMorph.
 *
 * Adding a new widget is a three-step job: a metadata entry in
 * src/engine/widgetRegistry.js, a component file in src/widgets/, and one line
 * here. No other file changes.
 */

import KpiRevenue from './KpiRevenue';
import KpiTransactions from './KpiTransactions';
import KpiSuccessRate from './KpiSuccessRate';
import KpiFailed from './KpiFailed';
import KpiAvgTicket from './KpiAvgTicket';
import ChartTransactionsOverTime from './ChartTransactionsOverTime';
import ChartFailuresByReason from './ChartFailuresByReason';
import ChartFailuresByRegion from './ChartFailuresByRegion';
import ChartMethodComparison from './ChartMethodComparison';
import TableFailedTransactions from './TableFailedTransactions';
import TableTopMerchants from './TableTopMerchants';
import TimelineSystemEvents from './TimelineSystemEvents';
import PanelRootCause from './PanelRootCause';
import ChecklistResolution from './ChecklistResolution';
import PanelLiveAlerts from './PanelLiveAlerts';
import BoardMethodComparison from './BoardMethodComparison';
import ActionExportReport from './ActionExportReport';

export const WIDGET_COMPONENTS = {
  kpi_revenue: KpiRevenue,
  kpi_transactions: KpiTransactions,
  kpi_success_rate: KpiSuccessRate,
  kpi_failed: KpiFailed,
  kpi_avg_ticket: KpiAvgTicket,
  chart_transactions_over_time: ChartTransactionsOverTime,
  chart_failures_by_reason: ChartFailuresByReason,
  chart_failures_by_region: ChartFailuresByRegion,
  chart_method_comparison: ChartMethodComparison,
  table_failed_transactions: TableFailedTransactions,
  table_top_merchants: TableTopMerchants,
  timeline_system_events: TimelineSystemEvents,
  panel_root_cause: PanelRootCause,
  checklist_resolution: ChecklistResolution,
  panel_live_alerts: PanelLiveAlerts,
  board_method_comparison: BoardMethodComparison,
  action_export_report: ActionExportReport,
};

export function getWidgetComponent(id) {
  return WIDGET_COMPONENTS[id] || null;
}
