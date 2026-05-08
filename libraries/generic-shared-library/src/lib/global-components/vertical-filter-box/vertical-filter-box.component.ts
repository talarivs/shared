import { Component, OnInit, Input, OnChanges, SimpleChanges, OnDestroy, AfterViewInit, ElementRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ChartFilterHandlerService } from '../../shared-services/chart-filter-handler.service';
import { Subscription } from 'rxjs';
import { formatDisplayText, formatValueSafely } from '../../utils/text-case.utils';

@Component({
  selector: 'app-vertical-filter-component',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vertical-filter-box.component.html',
  styleUrls: ['./vertical-filter-box.component.scss']
})
export class VerticalFilterComponent implements OnInit, OnChanges, OnDestroy {

  private resizeObserver?: ResizeObserver;

  @Input() data: any; // widget config passed by renderer

  /**
   * Display-formatting helpers for template.
   * Per UI Standards (Point 3): filter names/values in Capital Case.
   * Override via data.textCase ('capital' | 'camel' | 'none').
   */
  formatLabel(value: unknown): string {
    const mode = (this.data?.textCase || 'capital') as any;
    return formatDisplayText(value, mode);
  }
  formatOption(value: unknown): string {
    const mode = (this.data?.textCase || 'capital') as any;
    return formatValueSafely(value, mode);
  }

  accounts: string[] = [];
  // support single or multi select
  selectedAccount: string = '';
  selectedAccounts: string[] = [];
  isLoading = false;

  protected filterSub?: Subscription;

  constructor(
    private http: HttpClient,
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    private chartFilterHandler: ChartFilterHandlerService,
    private elRef: ElementRef,
  ) {}

  ngAfterViewInit(): void {
    try {
      this.resizeObserver = new ResizeObserver(() => {
        try {
          // Dispatch window resize as a fallback so charts can react to container changes
          window.dispatchEvent(new Event('resize'));
        } catch (e) {
          // ignore
        }
      });
      // Observe the component host element
      this.resizeObserver.observe(this.elRef.nativeElement);
    } catch (e) {
      // Environment may not support ResizeObserver; nothing to do
    }
  }

  ngOnInit(): void {
    console.log('VerticalFilterComponent: ngOnInit, data=', this.data);
    // If data is already set (e.g. via direct assignment), load immediately
    if (this.data?.apiUrl) {
      this.loadFromApi();
    }
    // Subscribe to global filter changes so this widget reloads when global filters refresh.
    this.filterSub = this.globalFilterService.filter$.subscribe((filters: any) => {
      // Reload on global filter changes. Only skip if the event was triggered by this widget itself
      if (filters?.widgetId != null && String(filters.widgetId) === String(this.data?.widgetId)) {
        // skip self-triggered emissions
        return;
      }
      console.log('VerticalFilterComponent: global filters changed (external), clearing selection and reloading', filters);
      // Clear local selection state without emitting back to GlobalFilterService
      this.selectedAccount = '';
      this.selectedAccounts = [];
      this.loadFromApi();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    console.log('VerticalFilterComponent: ngOnChanges, data=', changes['data']?.currentValue);
    if (changes['data'] && this.data) {
      this.loadFromApi();
    }
  }

  ngOnDestroy(): void {
    this.filterSub?.unsubscribe();
    try {
      this.resizeObserver?.disconnect();
    } catch (e) {}
  }

  protected loadFromApi(): void {
    console.log('VerticalFilterComponent: loadFromApi called, data=', this.data);
    if (!this.data?.apiUrl) {
      console.error('VerticalFilterComponent: missing apiUrl in widget data');
      return;
    }

    this.isLoading = true;

    this.configService.getConfig(this.data.apiUrl, this.data, {}, this.data?.method || 'post').subscribe({
      next: (res) => {
        console.log('VerticalFilterComponent: API response raw=', res);
        // Normalize response and extract `global_account` values
        try {
          let allBars: any[] = [];

          // Handle different response structures:
          // 1. ConfigService unwraps to {bar: [...]} directly
          if (Array.isArray(res?.bar)) {
            allBars = res.bar;
          }
          // 2. res.data.bar
          else if (Array.isArray(res?.data?.bar)) {
            allBars = res.data.bar;
          }
          // 3. res.responseList[].data[].bar[]
          else {
            const responseList = res?.responseList || res?.data?.responseList || [];
            responseList.forEach((r: any) => {
              const dataArray = r?.data || [];
              dataArray.forEach((d: any) => {
                if (Array.isArray(d?.bar)) {
                  allBars.push(...d.bar);
                }
              });
            });
          }

          console.log('VerticalFilterComponent: allBars=', allBars);

          const categoryKey = this.data?.categoryKey  ;
          const names = allBars.map((b) => b?.[categoryKey]).filter((n) => !!n);

          // unique preserve order
          let unique = Array.from(new Set(names));

          // Support moving a specific item (or items) to the end,
          // JSON keys supported: `lastItem` (preferred) or legacy `dataLast`.
          const lastSpec = this.data?.lastItem ?? this.data?.dataLast;
          if (lastSpec) {
            const lastList = Array.isArray(lastSpec) ? lastSpec : [lastSpec];
            // Normalize comparison (trim + case-insensitive)
            const normalize = (s: string) => s?.toString().trim().toLowerCase();
            const toMove: string[] = [];
            const remaining: string[] = [];

            const normalizedToMove = lastList.map(normalize);

            unique.forEach((item) => {
              if (normalizedToMove.includes(normalize(item))) {
                toMove.push(item);
              } else {
                remaining.push(item);
              }
            });

            // Append specified items in the order they were listed in JSON
            const orderedToMove: string[] = [];
            for (const spec of lastList) {
              const match = toMove.find((t) => normalize(t) === normalize(spec));
              if (match) orderedToMove.push(match);
            }

            unique = remaining.concat(orderedToMove);
          }

          this.accounts = unique;
          console.log('VerticalFilterComponent: accounts=', this.accounts);
        } catch (e) {
          console.error('VerticalFilterComponent: failed to parse API response', e, res);
          this.accounts = [];
        }

        this.isLoading = false;
      },
      error: (err) => {
        console.error('VerticalFilterComponent: API error', err);
        this.isLoading = false;
      }
    });
  }

  selectAccount(name: string) {
    const isMulti = !!this.data?.isMultiSelect;
    const key = (this.data?.filterKey || this.data?.categoryKey || '').toString().trim();

    if (isMulti) {
      const idx = this.selectedAccounts.indexOf(name);
      if (idx > -1) {
        this.selectedAccounts.splice(idx, 1);
      } else {
        this.selectedAccounts.push(name);
      }

      if (key) {
        this.globalFilterService.updateFilterSelection(key, this.selectedAccounts.slice(), false, this.data?.widgetId);
      }
    } else {
      this.selectedAccount = name;
      if (key) {
        this.globalFilterService.updateFilterSelection(key, [name], false, this.data?.widgetId);
      }
    }
  }

  isSelected(name: string): boolean {
    if (!!this.data?.isMultiSelect) {
      return this.selectedAccounts.indexOf(name) > -1;
    }
    return this.selectedAccount === name;
  }
}