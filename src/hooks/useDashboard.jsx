import { createContext, useContext } from 'react';

/**
 * The dashboard context.
 *
 * WebMorph renders widgets dynamically - the layout engine decides which ones
 * appear, so App.jsx cannot know in advance what props each widget needs. If we
 * passed data down as props we would have to pass every possible prop to every
 * widget "just in case".
 *
 * Instead the dashboard puts one object into context and each widget pulls out
 * only what it needs with useDashboard(). Widget-specific instructions (size,
 * variant) still arrive as normal props, because those differ per placement.
 *
 * What is in the object:
 *   rows             transactions after the active filters
 *   allTransactions  all 7 days, unfiltered - needed for baseline comparisons
 *   events           all system events
 *   filters          the active filter object
 *   setFilter        change one filter
 *   dark             true in the incident console, so charts pick dark colours
 *   density          'compact' | 'normal' | 'comfortable'
 *   trackWidget      called when a widget is interacted with (personalisation)
 *   goToIntent       switch the whole dashboard to another intent
 */
const DashboardContext = createContext(null);

export function DashboardProvider({ value, children }) {
  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard() {
  const value = useContext(DashboardContext);
  if (!value) {
    throw new Error('useDashboard must be used inside a DashboardProvider');
  }
  return value;
}
