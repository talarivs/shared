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
    private _screenFloating = true;

    get screenFloating(): boolean {
        return this._screenFloating;
    }

    constructor(private ngZone: NgZone) { }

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
        const vh = window.innerHeight;
        const root = document.documentElement;

        if (this.rowCount > 0) {
            if (!this._screenFloating) {
                // No-scroll: fit everything in viewport
                // With CSS stripping: card-header(24px) + card-body-padding(4px) + card-margin(4px) = 32px per row
                // Plus row title(~20px) + gap(2px) = ~54px per row
                const fixedOverhead = 140; // toolbar(40) + filters(60) + container-margins(40)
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

    destroy(): void {
        this.resizeSub?.unsubscribe();
        document.documentElement.classList.remove('dvm-no-scroll');
        this._screenFloating = true;
        this.initialized = false;
    }
}