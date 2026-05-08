import { HttpClient } from '@angular/common/http';
import { Injectable, OnDestroy, SkipSelf } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { GlobalFilterService } from './global-filter-service';

class ForwardingFilterSubject<T> extends Subject<T> {
  constructor(private readonly forward: (value: T) => void) {
    super();
  }

  override next(value: T): void {
    super.next(value);
    this.forward(value);
  }
}

@Injectable()
export class LocalWidgetFilterService extends GlobalFilterService implements OnDestroy {
  private readonly parentFilterSub: Subscription;
  private localFilterKeys = new Set<string>();
  private mirroringParentEvent = false;

  constructor(
    protected override http: HttpClient,
    @SkipSelf() private readonly parentGlobalFilterService: GlobalFilterService,
  ) {
    super(http);

    this.filters = this.createEmptyFilters();

    const forwardingSubject = new ForwardingFilterSubject<any>((event) =>
      this.forwardEventToParentIfNeeded(event),
    );
    this.filterSubject = forwardingSubject;
    this.filter$ = forwardingSubject.asObservable();

    this.parentFilterSub = this.parentGlobalFilterService.filter$.subscribe((event) => {
      this.mirroringParentEvent = true;
      this.filterSubject.next(this.mergeWithLocalFilters(event));
      this.mirroringParentEvent = false;
    });
  }

  setLocalFilterKeys(keys: string[]): void {
    this.localFilterKeys = new Set(
      (keys || []).map((key) => String(key || '').trim()).filter((key) => !!key),
    );
  }

  override isSelected(key: string, value: any): boolean {
    const current = this.getCurrentFilters();
    const selected = current?.requestParams?.[key] ?? current?.queryParams?.[key];
    return this.matchesSelectedValue(selected, value);
  }

  override getCurrentFilters(): any {
    return this.mergeFilterState(this.parentGlobalFilterService.getCurrentFilters(), this.filters);
  }

  override updateFilterSelection(
    keyOrKeys: string | string[],
    values: any[] | any,
    isQueryParam = false,
    widgetId?: string,
    emit = true,
    filterListener?: string | string[],
    listenerExtraParams?: { [widgetId: string]: { [key: string]: any } },
  ): void {
    const keys = this.normalizeKeys(keyOrKeys);

    if (widgetId || !this.areAllLocalKeys(keys)) {
      this.parentGlobalFilterService.updateFilterSelection(
        keyOrKeys,
        values,
        isQueryParam,
        widgetId,
        emit,
        filterListener,
        listenerExtraParams,
      );
      return;
    }

    keys.forEach((key) => {
      const selectedValue = Array.isArray(values) ? values?.[0] ?? null : values;
      this.selectedFilters[key] = this.cloneValue(selectedValue);

      if (isQueryParam) {
        this.filters.queryParams[key] = this.cloneValue(values);
      } else {
        this.filters.requestParams[key] = this.cloneValue(values);
      }
    });

    this.widgetId = null;

    if (!emit) {
      return;
    }

    this.filterSubject.next(
      this.mergeWithLocalFilters({
        ...this.filters,
        widgetId: null,
        changedFilterKey: keys.length === 1 ? keys[0] : keys,
        filterListener,
        ...(listenerExtraParams ? { listenerExtraParams } : {}),
      }),
    );
    this.currentSelectedFilter.next({ key: keys });
  }

  override resetFilterSelection(
    key: string,
    isQueryParam = false,
    filterListener?: string | string[],
  ): void {
    if (!filterListener && this.isLocalKey(key)) {
      delete this.selectedFilters[key];

      if (isQueryParam) {
        delete this.filters.queryParams[key];
      } else {
        delete this.filters.requestParams[key];
      }

      this.filterSubject.next(
        this.mergeWithLocalFilters({
          ...this.filters,
          widgetId: null,
        }),
      );
      return;
    }

    this.parentGlobalFilterService.resetFilterSelection(key, isQueryParam, filterListener);
  }

  override deleteKey(key: string, isQueryParam = false): void {
    if (this.isLocalKey(key)) {
      delete this.selectedFilters[key];

      if (isQueryParam) {
        delete this.filters.queryParams[key];
      } else {
        delete this.filters.requestParams[key];
      }
      return;
    }

    this.parentGlobalFilterService.deleteKey(key, isQueryParam);
  }

  override updateAllFilters(newFilters: any): void {
    this.filters = this.createEmptyFilters(newFilters);
    this.selectedFilters = {};
    this.filterSubject.next(
      this.mergeWithLocalFilters({
        ...this.filters,
        widgetId: null,
      }),
    );
    this.currentSelectedFilter.next({});
  }

  override clearAllFilters(): void {
    this.filters = this.createEmptyFilters();
    this.selectedFilters = {};
    this.filterSubject.next(
      this.mergeWithLocalFilters({
        queryParams: {},
        requestParams: {},
        widgetId: null,
        changedFilterKey: null,
      }),
    );
    this.currentSelectedFilter.next('');
  }

  override emitCurrentFilters(): void {
    this.filterSubject.next(
      this.mergeWithLocalFilters({
        ...this.filters,
        widgetId: null,
      }),
    );
  }

  override initialTrigger(): void {
    this.filterSubject.next(
      this.mergeWithLocalFilters({
        queryParams: {},
        requestParams: {},
        widgetId: null,
        skipReload: true,
      }),
    );
  }

  ngOnDestroy(): void {
    this.parentFilterSub.unsubscribe();
  }

  private normalizeKeys(keyOrKeys: string | string[]): string[] {
    return Array.isArray(keyOrKeys)
      ? keyOrKeys
      : String(keyOrKeys || '')
          .split(',')
          .map((key) => key.trim())
          .filter((key) => !!key);
  }

  private isLocalKey(key: string): boolean {
    return this.localFilterKeys.has(String(key || '').trim());
  }

  private areAllLocalKeys(keys: string[]): boolean {
    return keys.length > 0 && keys.every((key) => this.isLocalKey(key));
  }

  private createEmptyFilters(source?: any): any {
    return {
      queryParams: { ...(source?.queryParams || {}) },
      requestParams: { ...(source?.requestParams || {}) },
    };
  }

  private mergeFilterState(base: any, localOverrides: any): any {
    return {
      ...(base || {}),
      ...(localOverrides || {}),
      queryParams: {
        ...(base?.queryParams || {}),
        ...(localOverrides?.queryParams || {}),
      },
      requestParams: {
        ...(base?.requestParams || {}),
        ...(localOverrides?.requestParams || {}),
      },
    };
  }

  private mergeWithLocalFilters(event: any): any {
    if (!event || typeof event !== 'object') {
      return this.getCurrentFilters();
    }

    const merged = this.mergeFilterState(event, this.filters);

    return {
      ...event,
      queryParams: merged.queryParams,
      requestParams: merged.requestParams,
    };
  }

  private forwardEventToParentIfNeeded(event: any): void {
    if (this.mirroringParentEvent || !this.shouldForwardEvent(event)) {
      return;
    }

    const parentState = this.parentGlobalFilterService.getCurrentFilters();
    const strippedEvent = this.removeLocalFilters(event);

    (this.parentGlobalFilterService as any).filterSubject.next({
      ...strippedEvent,
      queryParams: {
        ...(parentState?.queryParams || {}),
        ...(strippedEvent?.queryParams || {}),
      },
      requestParams: {
        ...(parentState?.requestParams || {}),
        ...(strippedEvent?.requestParams || {}),
      },
    });
  }

  private shouldForwardEvent(event: any): boolean {
    return !!(
      event?.widgetId ||
      event?.sourceWidgetId ||
      event?.legendSync ||
      event?.isCategoryFilter
    );
  }

  private removeLocalFilters(event: any): any {
    const queryParams = { ...(event?.queryParams || {}) };
    const requestParams = { ...(event?.requestParams || {}) };

    this.localFilterKeys.forEach((key) => {
      delete queryParams[key];
      delete requestParams[key];
    });

    return {
      ...event,
      queryParams,
      requestParams,
    };
  }

  private matchesSelectedValue(selected: any, value: any): boolean {
    if (Array.isArray(selected)) {
      if (Array.isArray(value)) {
        return this.areValuesEquivalent(selected, value);
      }
      return selected.some((item) => this.areValuesEquivalent(item, value));
    }

    return this.areValuesEquivalent(selected, value);
  }

  private areValuesEquivalent(a: any, b: any): boolean {
    return JSON.stringify(this.normalizeValue(a)) === JSON.stringify(this.normalizeValue(b));
  }

  private normalizeValue(value: any): any {
    if (Array.isArray(value)) {
      return value
        .map((item) => this.normalizeValue(item))
        .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
    }

    if (value && typeof value === 'object') {
      return Object.keys(value)
        .sort()
        .reduce((acc: any, key: string) => {
          acc[key] = this.normalizeValue(value[key]);
          return acc;
        }, {});
    }

    return value;
  }
}
