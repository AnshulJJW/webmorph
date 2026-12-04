/**
 * Display formatting helpers.
 *
 * Every function here is pure: same input, same output, no side effects.
 * Keeping them in one file is what makes a rupee amount look identical in a
 * KPI tile, a table cell and a chart tooltip.
 *
 * Naming convention used across the app:
 *   format*  - numbers, money and dates
 *   *Label   - turns a raw enum value into words for a human
 */

import { datasetMeta } from './dataset';

const SYMBOL = datasetMeta.currencySymbol; // the rupee sign

/** 1234567.5 -> "₹12,34,568"  (Indian digit grouping, whole rupees) */
export function formatCurrency(value) {
  return SYMBOL + Math.round(Number(value) || 0).toLocaleString('en-IN');
}

/** 1234.5 -> "₹1,234.50" - for tables, where the exact amount matters. */
export function formatCurrencyExact(value) {
  const n = Number(value) || 0;
  return (
    SYMBOL + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}

/**
 * Short form for headline numbers, using the Indian units an ops team reads:
 * 12,000,000 -> "₹1.20Cr"    340,000 -> "₹3.40L"    8,500 -> "₹8.5K"
 */
export function formatCurrencyCompact(value) {
  const n = Math.round(Number(value) || 0);
  if (n >= 10000000) return SYMBOL + (n / 10000000).toFixed(2) + 'Cr';
  if (n >= 100000) return SYMBOL + (n / 100000).toFixed(2) + 'L';
  if (n >= 1000) return SYMBOL + (n / 1000).toFixed(1) + 'K';
  return SYMBOL + n.toLocaleString('en-IN');
}

/** 12345 -> "12,345" */
export function formatNumber(value) {
  return (Number(value) || 0).toLocaleString('en-IN');
}

/** Percentages travel as 0-100 numbers, so pass 93.12 to get "93.1%". */
export function formatPercent(value, decimals = 1) {
  return (Number(value) || 0).toFixed(decimals) + '%';
}

/** "+4.2%" / "-1.8%" - keeps the sign so trend chips read correctly. */
export function formatDelta(value, decimals = 1) {
  if (value === null || value === undefined) return '-';
  const n = Number(value);
  return (n > 0 ? '+' : '') + n.toFixed(decimals) + '%';
}

/** "14:32" (24-hour, because ops logs are 24-hour) */
export function formatTime(input) {
  return new Date(input).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/** "4 Dec, 14:32" */
export function formatDateTime(input) {
  const d = new Date(input);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' + formatTime(d);
}

/** "4 Dec" */
export function formatDate(input) {
  return new Date(input).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** "just now" / "12m ago" / "3h ago" / "2d ago" */
export function formatRelativeTime(input) {
  const minutes = Math.round((Date.now() - new Date(input).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return minutes + 'm ago';
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours + 'h ago';
  return Math.round(hours / 24) + 'd ago';
}

/** "gateway_timeout" -> "Gateway timeout" */
export function reasonLabel(reason) {
  if (!reason) return 'Unknown';
  const text = reason.split('_').join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "netbanking" -> "Netbanking", but "UPI" stays "UPI". */
export function methodLabel(method) {
  if (!method) return '';
  if (method === method.toUpperCase()) return method;
  return method.charAt(0).toUpperCase() + method.slice(1);
}

/** "latency_spike" -> "Latency spike" */
export function eventTypeLabel(eventType) {
  return reasonLabel(eventType);
}
