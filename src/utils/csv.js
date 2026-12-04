/**
 * CSV export, done entirely in the browser.
 *
 * There is no backend, so we build the file as a string, wrap it in a Blob
 * (an in-memory file), and click a temporary link for the user. This is the
 * same technique real dashboards use for small exports.
 */

/**
 * Escape one value for CSV.
 * A field must be quoted if it contains a comma, a quote or a newline, and
 * inner quotes are doubled. Getting this wrong is the usual reason exported
 * files break in Excel.
 */
function escapeCell(value) {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (text.includes('"') || text.includes(',') || text.includes('\n')) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

/**
 * Turn rows of objects into CSV text.
 * columns: [{ key: 'amount', label: 'Amount', get?: (row) => value }]
 */
export function buildCsv(columns, rows) {
  const lines = [];

  lines.push(columns.map((column) => escapeCell(column.label)).join(','));

  for (const row of rows) {
    const cells = [];
    for (const column of columns) {
      const value = column.get ? column.get(row) : row[column.key];
      cells.push(escapeCell(value));
    }
    lines.push(cells.join(','));
  }

  return lines.join('\r\n');
}

/** Trigger a download of `text` as `filename`. Returns nothing. */
export function downloadCsv(filename, text) {
  // The BOM makes Excel open UTF-8 files (and the rupee symbol) correctly.
  const blob = new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Release the memory the Blob used.
  URL.revokeObjectURL(url);
}

/** Today's date as 2026-12-04, for filenames. */
export function fileStamp() {
  const d = new Date();
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}
