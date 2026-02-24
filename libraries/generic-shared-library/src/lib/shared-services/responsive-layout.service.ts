import { Injectable, NgZone } from '@angular/core';
import { Subject, Subscription, fromEvent } from 'rxjs';
import { debounceTime } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class ResponsiveLayoutService {
  private reflowSubject = new Subject<void>();
  reflow$ = this.reflowSubject.asObservable();
  private resizeSub?: Subscription;
  private initialized = false;
  private rowCount = 0;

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

  triggerReflow(): void {
    this.updateCSSVariables();
    this.reflowSubject.next();
  }

  private updateCSSVariables(): void {
    const vh = window.innerHeight;
    const root = document.documentElement;

    if (this.rowCount > 0) {
      // Dynamic: fill viewport based on actual number of chart rows
      // Fixed overhead: toolbar(40) + title(40) + filters(50) + container margins(48)
      const fixedOverhead = 180;
      // Per-row overhead: row title area + card padding + gap between rows
      const rowOverhead = 60;

      const available = vh - fixedOverhead - (this.rowCount * rowOverhead);
      const chartHeight = Math.max(200, Math.round(available / this.rowCount));
      root.style.setProperty('--dvm-chart-height', `${chartHeight}px`);

      const chartHeightMd = Math.max(250, Math.round(chartHeight * 1.2));
      root.style.setProperty('--dvm-chart-height-md', `${chartHeightMd}px`);

      const chartHeightLg = Math.max(300, Math.round(chartHeight * 1.43));
      root.style.setProperty('--dvm-chart-height-lg', `${chartHeightLg}px`);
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

  destroy(): void {
    this.resizeSub?.unsubscribe();
    this.initialized = false;
  }
}
