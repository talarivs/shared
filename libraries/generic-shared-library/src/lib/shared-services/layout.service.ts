import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

/**
 * A row-shape spec for a Custom Layout template. The dashboard's existing
 * widgets are flattened and re-bucketed into rows of the given sizes.
 *
 * Example: rowCounts [2, 3, 1] → row 1 holds 2 widgets, row 2 holds 3,
 * row 3 holds 1. The underlying widgets are taken from the dashboard's own
 * config in document order.
 */
export interface LayoutPreset {
  id: string;
  name: string;
  rowCounts: number[];
}

export interface LayoutManifest {
  layouts: LayoutPreset[];
}

const STORAGE_KEY_ACTIVE_LAYOUT = 'dvm.layout.activeId';

@Injectable({ providedIn: 'root' })
export class LayoutService {
  private manifestCache: LayoutManifest | null = null;

  private manifestSubject = new BehaviorSubject<LayoutManifest | null>(null);
  manifest$ = this.manifestSubject.asObservable();

  /**
   * Active layout id, or `null` for "use the dashboard's own pageContent".
   * Boot-time hydrated from localStorage; emits whenever user picks a layout.
   */
  private activeLayoutIdSubject = new BehaviorSubject<string | null>(null);
  activeLayoutId$ = this.activeLayoutIdSubject.asObservable();

  /**
   * The last layout id that was *persisted* to localStorage (the saved
   * baseline). The "active" id may diverge during preview before the user
   * commits via the toolbar Save button.
   */
  private savedLayoutId: string | null = null;

  /**
   * True while a previewed layout is live but not yet saved. The toolbar
   * "Save Theme" button subscribes (alongside ThemeService.pendingPreview$)
   * so a single Save commits both pending theme AND pending layout.
   */
  private pendingLayoutSubject = new BehaviorSubject<boolean>(false);
  pendingLayout$ = this.pendingLayoutSubject.asObservable();

  constructor(private http: HttpClient) {
    this.savedLayoutId = this.readSavedLayoutId();
    this.activeLayoutIdSubject.next(this.savedLayoutId);
  }

  /** Load the manifest JSON listing all layout presets. */
  loadManifest(): Observable<LayoutManifest> {
    if (this.manifestCache) return of(this.manifestCache);
    return this.http
      .get<LayoutManifest>('assets/layout-config/layouts-manifest.json')
      .pipe(
        tap((m) => {
          this.manifestCache = m;
          this.manifestSubject.next(m);
        }),
        catchError(() => {
          const empty: LayoutManifest = { layouts: [] };
          this.manifestCache = empty;
          this.manifestSubject.next(empty);
          return of(empty);
        }),
      );
  }

  getManifest(): LayoutManifest | null {
    return this.manifestCache;
  }

  /** Find a layout by id from the loaded manifest. */
  getLayout(id: string | null): LayoutPreset | null {
    if (!id || !this.manifestCache) return null;
    return this.manifestCache.layouts.find((l) => l.id === id) || null;
  }

  /** Currently-active layout id (in-memory). */
  getActiveLayoutId(): string | null {
    return this.activeLayoutIdSubject.value;
  }

  /**
   * Apply a layout selection live (no persistence). Sets the pending flag so
   * the toolbar Save button surfaces; the user commits via commitPendingLayout().
   * Mirrors ThemeService.applyTemplatePreview / applyCustomPresetPreview.
   */
  applyLayoutPreview(id: string | null): void {
    this.activeLayoutIdSubject.next(id);
    this.pendingLayoutSubject.next(id !== this.savedLayoutId);
  }

  /**
   * Apply + persist a layout selection in one step. Used for destructive
   * intents like "Clear Layout" where preview-then-save would be friction.
   */
  setActiveLayoutId(id: string | null): void {
    this.persistLayoutId(id);
    this.savedLayoutId = id;
    this.activeLayoutIdSubject.next(id);
    this.pendingLayoutSubject.next(false);
  }

  /** Persist the currently-previewed layout id to localStorage. Called by
   *  the toolbar Save button alongside ThemeService.commitPendingPreview. */
  commitPendingLayout(): void {
    if (!this.pendingLayoutSubject.value) return;
    const id = this.activeLayoutIdSubject.value;
    this.persistLayoutId(id);
    this.savedLayoutId = id;
    this.pendingLayoutSubject.next(false);
  }

  /** Drop any in-flight preview and revert to the last-saved layout. */
  discardPendingLayout(): void {
    if (!this.pendingLayoutSubject.value) return;
    this.activeLayoutIdSubject.next(this.savedLayoutId);
    this.pendingLayoutSubject.next(false);
  }

  /** Drop layout entirely (saved + any pending). Persists null. */
  clearActiveLayout(): void {
    this.setActiveLayoutId(null);
  }

  private persistLayoutId(id: string | null): void {
    try {
      if (id) {
        localStorage.setItem(STORAGE_KEY_ACTIVE_LAYOUT, id);
      } else {
        localStorage.removeItem(STORAGE_KEY_ACTIVE_LAYOUT);
      }
    } catch {
      /* ignore */
    }
  }

  private readSavedLayoutId(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEY_ACTIVE_LAYOUT);
    } catch {
      return null;
    }
  }

  /**
   * Reshape a dashboard pageContent into the rows specified by the given
   * layout preset. Widgets are taken from `pageContent` in document order;
   * the first `sum(rowCounts)` widgets are packed into the layout pattern,
   * then any leftover widgets continue in rows sized to the layout's
   * *last* row count — so the dashboard ends with the same visual rhythm
   * as the layout's final row (e.g. [2,3,1] with 9 widgets ends in three
   * col-12 rows; [3,3,3] with 10 widgets ends with a row of 1). The very
   * last row may be short if widgets don't divide evenly. If no layout
   * matches, the original pageContent is returned unchanged.
   *
   * Bootstrap col classes are computed per-row from the row's actual width
   * so widgets fill the row evenly (1 → col-12, 2 → col-md-6, 3 → col-md-4,
   * 4 → col-md-3, fall back to a percentage-based width otherwise).
   */
  reshapePageContent(pageContent: any[] | null | undefined, layoutId: string | null): any[] {
    const safeOriginal = Array.isArray(pageContent) ? pageContent : [];
    const layout = this.getLayout(layoutId);
    if (!layout) return safeOriginal;

    const widgets: any[] = [];
    for (const row of safeOriginal) {
      const cols = Array.isArray(row?.columns) ? row.columns : [];
      for (const col of cols) widgets.push(col);
    }
    if (!widgets.length) return safeOriginal;

    // Drop zero/negative entries so they can't consume slots silently.
    const validRowCounts = layout.rowCounts.filter(
      (n) => Number.isFinite(n) && n > 0,
    );
    if (!validRowCounts.length) return safeOriginal;

    const rows: any[] = [];
    let cursor = 0;
    const pushRow = (count: number, idSuffix: string) => {
      const actualSize = Math.min(count, widgets.length - cursor);
      const sized = widgets.slice(cursor, cursor + actualSize).map((w) => ({
        ...w,
        class: this.colClassForRowSize(actualSize),
      }));
      rows.push({ id: `dvm-layout-${layout.id}-${idSuffix}`, columns: sized });
      cursor += actualSize;
    };

    // Cycle the layout's rowCounts pattern until every widget is placed —
    // e.g. layout [3, 5] with 16 widgets produces rows of 3, 5, 3, 5. Without
    // cycling, anything past the first pattern pass falls off (or, with a
    // last-row-only repeat, the rhythm breaks: 3, 5, 5, 5, …). The final row
    // may be shorter than its pattern slot if widgets run out — pushRow's
    // actualSize handles the truncation.
    let patternIdx = 0;
    let rowOrdinal = 1;
    while (cursor < widgets.length) {
      const count = validRowCounts[patternIdx % validRowCounts.length];
      pushRow(count, `row${rowOrdinal}`);
      patternIdx++;
      rowOrdinal++;
    }

    return rows.length ? rows : safeOriginal;
  }

  private colClassForRowSize(size: number): string {
    if (size <= 1) return 'col-12';
    if (size === 2) return 'col-12 col-md-6';
    if (size === 3) return 'col-12 col-md-6 col-lg-4';
    if (size === 4) return 'col-12 col-md-6 col-lg-3';
    if (size === 6) return 'col-12 col-md-4 col-lg-2';
    // Fallback: equal share via Bootstrap's responsive cols, capped to 12.
    const span = Math.max(1, Math.floor(12 / size));
    return `col-12 col-md-${span}`;
  }
}

