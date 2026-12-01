/**
 * Writes CSV for spreadsheets (RFC 4180, comma separator).
 *
 * A value that starts with =, +, -, @, a tab or a carriage return is prefixed
 * with an apostrophe, so Excel, Google Sheets or LibreOffice show it as text
 * instead of running it as a formula (CSV injection). Every CSV the tool
 * writes goes through here.
 */

const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(value: string | number): string {
  const text = String(value);
  const safe = typeof value === 'string' && FORMULA_START.test(text) ? `'${text}` : text;

  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Rows as CSV text, one line each, ending with a newline. */
export function toCsv(rows: readonly (readonly (string | number)[])[]): string {
  return rows.map((row) => row.map(csvCell).join(',')).join('\n') + '\n';
}
