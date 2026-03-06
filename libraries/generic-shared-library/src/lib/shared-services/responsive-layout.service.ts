import { Injectable, NgZone } from '@angular/core';
import { Subject, Subscription, fromEvent } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import * as echarts from 'echarts';

@Injectable({ providedIn: 'root' })
export class ResponsiveLayoutService {
  private reflowSubject = new Subject<void>();
  reflow$ = this.reflowSubject.asObservable();
  private resizeSub?: Subscription;
  private initialized = false;
  private rowCount = 0;
  private _screenFloating = true;

  // Dashboard-level auto-resize + responsive grid for ECharts instances
  private chartResizeObserver?: ResizeObserver;
  private chartMutationObserver?: MutationObserver;
  private observedElements = new WeakSet<Element>();
  private gridAppliedElements = new WeakSet<Element>();
  private gridScanTimer?: ReturnType<typeof setInterval>;

  get screenFloating(): boolean {
    return this._screenFloating;
  }

  constructor(private ngZone: NgZone) {}

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    this.updateCSSVariables();

    this.ngZone.runOutsideAngular(() => {
      this.resizeSub = fromEvent(window, 'resize')
        .pipe(debounceTime(150))
        .subscribe(() => {
          this.updateCSSVariables();
          this.ngZone.run(() => this.reflowSubject.next());
        });
    });
  }

  setRowCount(count: number): void {
    this.rowCount = count;
    this.updateCSSVariables();
    this.reflowSubject.next();
  }

  setScreenFloating(value: boolean): void {
    this._screenFloating = value;
    const root = document.documentElement;
    if (!value) {
      root.classList.add('dvm-no-scroll');
      // Reset scroll position of the main content container
      const sidenavContent = document.querySelector('mat-sidenav-content, .mat-sidenav-content');
      if (sidenavContent) {
        sidenavContent.scrollTop = 0;
      }
    } else {
      root.classList.remove('dvm-no-scroll');
    }
    this.updateCSSVariables();
    this.reflowSubject.next();
  }

  triggerReflow(): void {
    this.updateCSSVariables();
    this.reflowSubject.next();
  }

  private updateCSSVariables(): void {
    // index.html sets body { zoom: 1/dpr; height: dpr*100vh } to bypass OS scaling.
    // Body coordinate system is dpr*100vh, so multiply innerHeight by dpr to match.
    const dpr = window.devicePixelRatio || 1;
    const vh = Math.round(window.innerHeight * dpr);
    const root = document.documentElement;

    if (this.rowCount > 0) {
      if (!this._screenFloating) {
        // No-scroll: fit everything in viewport
        const fixedOverhead = 190;
        const rowOverhead = 54;

        const available = vh - fixedOverhead - (this.rowCount * rowOverhead);
        const chartHeight = Math.max(80, Math.round(available / this.rowCount));
        root.style.setProperty('--dvm-chart-height', `${chartHeight}px`);
        root.style.setProperty('--dvm-chart-height-md', `${Math.round(chartHeight * 1.1)}px`);
        root.style.setProperty('--dvm-chart-height-lg', `${Math.round(chartHeight * 1.25)}px`);
      } else {
        // Normal scroll mode
        const fixedOverhead = 180;
        const rowOverhead = 60;

        const available = vh - fixedOverhead - (this.rowCount * rowOverhead);
        const chartHeight = Math.max(200, Math.round(available / this.rowCount));
        root.style.setProperty('--dvm-chart-height', `${chartHeight}px`);

        const chartHeightMd = Math.max(250, Math.round(chartHeight * 1.2));
        root.style.setProperty('--dvm-chart-height-md', `${chartHeightMd}px`);

        const chartHeightLg = Math.max(300, Math.round(chartHeight * 1.43));
        root.style.setProperty('--dvm-chart-height-lg', `${chartHeightLg}px`);
      }
    } else {
      // Fallback when row count is unknown
      const chartHeight = Math.max(200, Math.round((vh - 200) * 0.35));
      root.style.setProperty('--dvm-chart-height', `${chartHeight}px`);

      const chartHeightMd = Math.max(250, Math.round((vh - 200) * 0.42));
      root.style.setProperty('--dvm-chart-height-md', `${chartHeightMd}px`);

      const chartHeightLg = Math.max(300, Math.round((vh - 200) * 0.50));
      root.style.setProperty('--dvm-chart-height-lg', `${chartHeightLg}px`);
    }
  }

  /**
   * Dashboard-level auto-resize AND responsive grid for ALL ECharts instances.
   *
   * 1. ResizeObserver: auto-resizes charts when container dimensions change
   *    (initial flex layout, window resize, sidebar toggle).
   * 2. Grid scan: periodically detects new ECharts instances and applies
   *    responsive percentage-based grid config (containLabel: true) to
   *    cartesian charts. This prevents fixed-pixel grid padding from
   *    consuming chart area in compact containers.
   *
   * No per-component code needed — this handles everything from the dashboard.
   */
  startChartAutoResize(containerEl?: HTMLElement): void {
    const root = containerEl || document.body;

    this.chartResizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const chart = echarts.getInstanceByDom(entry.target as HTMLElement);
        chart?.resize();
      }
    });

    // Observe any existing chart containers
    this.observeChartContainers(root);

    // Watch for dynamically added chart containers (lazy-loaded components)
    this.chartMutationObserver = new MutationObserver(() => {
      this.observeChartContainers(root);
      this.applyResponsiveGridToAll(root);
    });
    this.chartMutationObserver.observe(root, { childList: true, subtree: true });

    // Periodically scan for new ECharts instances that need responsive grid.
    // Components call echarts.init() + setOption() asynchronously (after API calls),
    // so we poll until all charts are processed, then stop.
    this.gridScanTimer = setInterval(() => {
      this.applyResponsiveGridToAll(root);
    }, 500);
  }

  private observeChartContainers(root: HTMLElement): void {
    root.querySelectorAll('.card-body > div[id]').forEach((el) => {
      if (!this.observedElements.has(el)) {
        this.observedElements.add(el);
        this.chartResizeObserver?.observe(el);
      }
    });
  }

  /**
   * Find all ECharts instances in the dashboard and apply responsive grid
   * defaults to cartesian charts (those with xAxis/yAxis).
   * Pie, donut, treemap etc. are skipped (no cartesian grid).
   */
  private applyResponsiveGridToAll(root: HTMLElement): void {
    root.querySelectorAll('.card-body > div[id]').forEach((el) => {
      if (this.gridAppliedElements.has(el)) return;

      const chart = echarts.getInstanceByDom(el as HTMLElement);
      if (!chart) return;

      const option = chart.getOption() as any;
      if (!option) return;

      // Only apply to cartesian charts (have xAxis or yAxis)
      const hasCartesianAxis = option.xAxis?.length > 0 || option.yAxis?.length > 0;
      if (!hasCartesianAxis) {
        this.gridAppliedElements.add(el);
        return;
      }

      // Apply responsive percentage-based grid with containLabel.
      // Respect existing grid values if they are already larger (e.g. legend space).
      const existingGrid = option.grid?.[0] || {};
      const parsePct = (v: any, fallback: number) => {
        if (typeof v === 'string' && v.endsWith('%')) return parseFloat(v) || fallback;
        return fallback;
      };
      chart.setOption({
        grid: {
          top: Math.max(parsePct(existingGrid.top, 0), 10) + '%',
          left: Math.max(parsePct(existingGrid.left, 0), 2) + '%',
          right: Math.max(parsePct(existingGrid.right, 0), 4) + '%',
          bottom: Math.max(parsePct(existingGrid.bottom, 0), 5) + '%',
          containLabel: true,
        },
      });

      this.gridAppliedElements.add(el);
    });
  }

  stopChartAutoResize(): void {
    if (this.gridScanTimer) {
      clearInterval(this.gridScanTimer);
      this.gridScanTimer = undefined;
    }
    this.chartResizeObserver?.disconnect();
    this.chartMutationObserver?.disconnect();
    this.chartResizeObserver = undefined;
    this.chartMutationObserver = undefined;
  }

  destroy(): void {
    this.stopChartAutoResize();
    this.resizeSub?.unsubscribe();
    document.documentElement.classList.remove('dvm-no-scroll');
    this._screenFloating = true;
    this.initialized = false;
  }
}
