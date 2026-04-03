/**
 * Shared utility functions for table row/column freezing.
 *
 * Usage in any table component:
 *   import { isFrozenColumn, getFrozenColumnLeft, ... } from '../../utils/table-freeze.utils';
 *
 * Config keys (JSON):
 *   freezeRow:         boolean  – default true  (header stays sticky on vertical scroll)
 *   freezeColumn:      boolean  – default false (first N columns sticky on horizontal scroll)
 *   freezeColumnCount: number   – default 1
 *   freezeColumnWidth: number   – fallback pixel width for index-based tables (default 180)
 */

// ─── Config Readers ──────────────────────────────────────────────────────────

export function isFreezeColumnEnabled(data: any): boolean {
  return data?.freezeColumn === true;
}

export function isFreezeRowDisabled(data: any): boolean {
  return data?.freezeRow === false;
}

export function getFreezeColumnCount(data: any): number {
  return data?.freezeColumnCount || 1;
}

// ─── Column-name based (for mat-table / generic-table / app-table) ──────────

export function isFrozenColumn(
  data: any,
  displayedColumns: string[],
  column: string,
): boolean {
  if (!isFreezeColumnEnabled(data)) return false;
  const idx = displayedColumns.indexOf(column);
  return idx >= 0 && idx < getFreezeColumnCount(data);
}

export function isLastFrozenColumn(
  data: any,
  displayedColumns: string[],
  column: string,
): boolean {
  if (!isFreezeColumnEnabled(data)) return false;
  const idx = displayedColumns.indexOf(column);
  return idx === getFreezeColumnCount(data) - 1;
}

export function getFrozenColumnLeft(
  data: any,
  displayedColumns: string[],
  columnWidths: { [col: string]: number },
  defaultColWidth: number,
  column: string,
): number | null {
  if (!isFreezeColumnEnabled(data)) return null;
  const count = getFreezeColumnCount(data);
  const idx = displayedColumns.indexOf(column);
  if (idx < 0 || idx >= count) return null;
  let left = 0;
  for (let i = 0; i < idx; i++) {
    left += columnWidths[displayedColumns[i]] ?? defaultColWidth;
  }
  return left;
}

// ─── Grouped-header helpers (for generic-table) ─────────────────────────────

export function isFrozenGroup(
  data: any,
  displayedColumns: string[],
  group: { columns?: string[] },
): boolean {
  if (!isFreezeColumnEnabled(data) || !group.columns?.length) return false;
  return group.columns.every((col) => isFrozenColumn(data, displayedColumns, col));
}

export function getFrozenGroupLeft(
  data: any,
  displayedColumns: string[],
  columnWidths: { [col: string]: number },
  defaultColWidth: number,
  group: { columns?: string[] },
): number | null {
  if (!isFreezeColumnEnabled(data) || !group.columns?.length) return null;
  if (!isFrozenGroup(data, displayedColumns, group)) return null;
  return getFrozenColumnLeft(data, displayedColumns, columnWidths, defaultColWidth, group.columns[0]);
}

// ─── Index-based (for plain HTML tables like dynamic-edit-table) ────────────

export function isFrozenColumnIndex(data: any, index: number): boolean {
  return isFreezeColumnEnabled(data) && index < getFreezeColumnCount(data);
}

export function isLastFrozenColumnIndex(data: any, index: number): boolean {
  return isFreezeColumnEnabled(data) && index === getFreezeColumnCount(data) - 1;
}

export function getFrozenColumnLeftByIndex(
  data: any,
  index: number,
  colWidth?: number,
): number | null {
  if (!isFreezeColumnEnabled(data) || index >= getFreezeColumnCount(data)) return null;
  const width = colWidth || data?.freezeColumnWidth || 180;
  return index * width;
}
