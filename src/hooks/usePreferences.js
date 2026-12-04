import { useCallback } from 'react';
import usePersistentState from './usePersistentState';
import { STORE_KEYS } from '../utils/storage';

/**
 * Widget personalisation: pins, hidden widgets, and a click counter.
 *
 * Shape of the stored preferences object:
 *   { investigate_failures: { pinned: ['panel_root_cause'], hidden: [] }, ... }
 *
 * Preferences are stored PER INTENT on purpose. Pinning the alerts panel while
 * you are firefighting should not clutter next month's sales report.
 *
 * Shape of the stored history object:
 *   { table_failed_transactions: 12, chart_failures_by_reason: 3 }
 * A click count, nothing more. The layout engine turns it into at most 6 extra
 * priority points, so habit nudges the order without overriding the design.
 */
export default function usePreferences() {
  const [preferences, setPreferences] = usePersistentState(STORE_KEYS.preferences, {});
  const [history, setHistory] = usePersistentState(STORE_KEYS.history, {});

  /** Read one intent's preferences, with safe defaults. */
  const forIntent = useCallback(
    (intent) => preferences[intent] || { pinned: [], hidden: [] },
    [preferences]
  );

  /** Replace one intent's preferences without touching the others. */
  const update = useCallback(
    (intent, changes) => {
      setPreferences((previous) => {
        const current = previous[intent] || { pinned: [], hidden: [] };
        return { ...previous, [intent]: { ...current, ...changes } };
      });
    },
    [setPreferences]
  );

  const togglePin = useCallback(
    (intent, widgetId) => {
      const current = forIntent(intent);
      const pinned = current.pinned.includes(widgetId)
        ? current.pinned.filter((id) => id !== widgetId)
        : [...current.pinned, widgetId];
      // Pinning something that was hidden should also un-hide it.
      const hidden = current.hidden.filter((id) => id !== widgetId);
      update(intent, { pinned, hidden });
    },
    [forIntent, update]
  );

  const hideWidget = useCallback(
    (intent, widgetId) => {
      const current = forIntent(intent);
      if (current.hidden.includes(widgetId)) return;
      update(intent, {
        hidden: [...current.hidden, widgetId],
        pinned: current.pinned.filter((id) => id !== widgetId),
      });
    },
    [forIntent, update]
  );

  const showWidget = useCallback(
    (intent, widgetId) => {
      const current = forIntent(intent);
      update(intent, { hidden: current.hidden.filter((id) => id !== widgetId) });
    },
    [forIntent, update]
  );

  const resetIntent = useCallback(
    (intent) => update(intent, { pinned: [], hidden: [] }),
    [update]
  );

  /** Called by WidgetFrame on any click inside a widget. */
  const trackWidget = useCallback(
    (widgetId) => {
      setHistory((previous) => ({ ...previous, [widgetId]: (previous[widgetId] || 0) + 1 }));
    },
    [setHistory]
  );

  const clearHistory = useCallback(() => setHistory({}), [setHistory]);

  return {
    preferences,
    history,
    forIntent,
    togglePin,
    hideWidget,
    showWidget,
    resetIntent,
    trackWidget,
    clearHistory,
  };
}
