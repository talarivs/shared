import { Injectable } from '@angular/core';
import { GlobalFilterService } from './global-filter-service';

@Injectable({
  providedIn: 'root',
})
export class ChartFilterHandlerService {
  constructor(protected globalFilterService: GlobalFilterService) {}

  /**
   * Checks if the chart should reload based on the filter event.
   * Logic:
   * 1. skipReload flag → never reload (initial trigger).
   * 2. filterListener present → reload only if this widgetId is in the list.
   * 3. No filterListener AND a widgetId is present → this is a chart-click with no targets, skip.
   * 4. No filterListener AND no widgetId → global dropdown change, reload all.
   */
  shouldReload(filters: any, widgetId: string): boolean {
    // Initial trigger — charts already loaded via ngAfterViewInit.
    if (filters?.skipReload) return false;

    if (filters?.filterListener) {
      // A targeted event: only reload if this widgetId is explicitly listed.
      const listenerData = filters.filterListener;
      const listeners = Array.isArray(listenerData)
        ? listenerData
        : listenerData.split(',').map((s: string) => s.trim());

      const willReload = listeners.includes(widgetId);

      return willReload;
    }

    // A chart click with no filterListener set means it has no targeted listeners.
    // Do NOT reload any chart — the emitting chart forgot to configure targets.
    // Only reload all when it's a global dropdown change (no widgetId).
    if (filters?.widgetId) {
      return false;
    }

    return true;
  }

  /**
   * Handles user interaction (click) on the chart.
   * Logic:
   * 1. Extracts keys (string or array).
   * 2. Extracts listener config (supporting typo).
   * 3. Calls GlobalFilterService to update filter state.
   */
  updateFilterSelection(data: any, name: any): void {
    console.log('inside updateFilterSelection chart-filter-handler', data, name);
    if (!data?.filterKey) return;

    // Support both spellings: filterListener and filterListner
    const listener = data?.filterListener || data?.filterListner;

    // Normalize filter keys to an array
    const filterKeys: string[] = Array.isArray(data.filterKey)
      ? data.filterKey
      : (data.filterKey || '')
          .split(',')
          .map((k: string) => k.trim())
          .filter((k: string) => k);

    // Determine if we should toggle OFF (remove) or ON (update)
    // Rule: If ALL keys are currently selected with the same value, then we remove them.
    // Otherwise, we update/set them.
    let allSelected = true;

    // We need to store the values we intend to set so we don't re-calculate them
    const keyValues: { [key: string]: any } = {};

    for (const key of filterKeys) {
      // Extract value:
      // If 'name' is an object and has the key, use that.
      // Otherwise fallback to 'name' itself (primitive case).
      let value = name;
      if (name && typeof name === 'object' && !Array.isArray(name) && key in name) {
        value = name[key];
      }

      keyValues[key] = value;

      // Check if currently selected
      // isSelected expects a string; compare against the string form of value
      if (!this.globalFilterService.isSelected(key, String(value))) {
        allSelected = false;
      }
    }

    if (allSelected) {
      // Toggle OFF: Remove all filters
      filterKeys.forEach((key, index) => {
        const isLast = index === filterKeys.length - 1;
        if (isLast) {
          // Pass listener so only targeted charts reload, not ALL charts
          this.globalFilterService.resetFilterSelection(key, false, listener);
        } else {
          this.globalFilterService.deleteKey(key, false);
        }
      });
    } else {
      // Toggle ON: Update all filters
      filterKeys.forEach((key, index) => {
        const val = keyValues[key];
        // GlobalFilterService.updateFilterSelection expects an array of values
        const valArray = Array.isArray(val) ? val : [val];
        const isLast = index === filterKeys.length - 1;
        // We call updateFilterSelection for each key individually.
        // emit only on last.
        // Pass 'listener' to respect dashboard config (targeted updates).
        this.globalFilterService.updateFilterSelection(
          key,
          valArray,
          false,
          data.widgetId,
          isLast,
          listener,
        );
      });
    }
  }

  /**
   * Resets the filter selection for the given data configuration.
   */
  resetFilterSelection(data: any): void {
    if (!data?.filterKey) return;

    const filterKeys: string[] = Array.isArray(data.filterKey)
      ? data.filterKey
      : (data.filterKey || '')
          .split(',')
          .map((k: string) => k.trim())
          .filter((k: string) => k);

    const listener = data?.filterListener || data?.filterListner;

    filterKeys.forEach((key, index) => {
      const isLast = index === filterKeys.length - 1;
      if (isLast) {
        this.globalFilterService.resetFilterSelection(key, false, listener);
      } else {
        this.globalFilterService.deleteKey(key, false);
      }
    });
  }
}
