/**
 * Text Case Formatting Utilities
 *
 * Per UI Standards (Points 3 & 4):
 * - Filter/dropdown names and values → Camel Case OR Capital Case
 * - Chart/table headers → Camel Case OR Capital Case
 *
 * The default mode is 'capital' which produces "Total Sales Amount" from any input.
 */

export type TextCaseMode = 'capital' | 'camel' | 'none';

/**
 * Convert a string to Capital Case ("Title Case").
 * "total_sales" → "Total Sales"
 * "TOTAL SALES" → "Total Sales"
 * "total sales amount" → "Total Sales Amount"
 * "totalSales" → "Total Sales"
 */
export function toCapitalCase(input: unknown): string {
  if (input === null || input === undefined) return '';
  const str = String(input);
  if (!str.trim()) return '';
  // Normalize common separators + split camelCase boundaries
  let result = str.replace(/([a-z])([A-Z])/g, '$1 $2');
  result = result.replace(/[_\-]+/g, ' ');
  return result
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Convert a string to camelCase.
 * "total_sales" → "totalSales"
 * "Total Sales" → "totalSales"
 */
export function toCamelCase(input: unknown): string {
  if (input === null || input === undefined) return '';
  const str = String(input);
  if (!str.trim()) return '';
  const words = str
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_\-]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '';
  return words
    .map((word, i) => {
      const lower = word.toLowerCase();
      return i === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

/**
 * Format any display text according to the requested case mode.
 *
 * Use this wherever user-facing text comes from data keys / config / API responses
 * (filters, dropdowns, table headers, chart headers, legend labels, etc.)
 *
 * @param input - raw string
 * @param mode  - target case (default: 'capital')
 */
export function formatDisplayText(input: unknown, mode: TextCaseMode = 'capital'): string {
  if (input === null || input === undefined) return '';
  switch (mode) {
    case 'capital':
      return toCapitalCase(input);
    case 'camel':
      return toCamelCase(input);
    case 'none':
    default:
      return String(input);
  }
}

/**
 * Keep existing numeric/special values as-is, only format string values.
 * Useful for dropdown option values that may contain IDs, numbers, or already-formatted strings.
 */
export function formatValueSafely(value: unknown, mode: TextCaseMode = 'capital'): string {
  if (value === null || value === undefined) return '';
  // Leave numbers, booleans, and "All" sentinel alone
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value === 'All' || value === 'all') return 'All';
  return formatDisplayText(value, mode);
}
