import { Injectable } from '@angular/core';
import { GlobalFilterService } from './global-filter-service';

@Injectable({
  providedIn: 'root',
})
export class ChartFilterHandlerService {
  constructor(protected globalFilterService: GlobalFilterService) { }

  /**
   * Checks if the chart should reload based on the filter event.
   * Logic:
   * 1. If filterListener is NOT present in the event, return true (default behavior: all widgets update).
   * 2. If filterListener IS present, return true only if this widgetId is in the list.
   */
  shouldReload(filters: any, widgetId: string): boolean {
    // If the emission is marked as skipReload (e.g. initialTrigger),
    // charts should NOT fire an API call — they already loaded via ngAfterViewInit.
    if (filters?.skipReload) return false;

    if (filters?.filterListener) {
      const listenerData = filters.filterListener;
      const listeners = Array.isArray(listenerData)
        ? listenerData
        : listenerData.split(',').map((s: string) => s.trim());

      return listeners.includes(widgetId);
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
  updateFilterSelection(data: any, name: string | any | any[]): void {

    console.log("lclick 22 inside updateFilterSelection chart-filter-handler", data, name);

    console.log('inside updateFilterSelection chart-filter-handler', data, name);

    if (!data?.filterKey) return;

    // Support both spellings: filterListener and filterListner
    const listener = data?.filterListener || data?.filterListner;
    console.log("lclick 23 inside updateFilterSelection chart-filter-handler listener is ", listener);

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
      if (!this.globalFilterService.isSelected(key, value)) {
        allSelected = false;
      }
    }
    console.log("lclick 25 inside updateFilterSelection chart-filter-handler allSelected is ", allSelected);

    if (allSelected) {
      console.log("lclick 26 inside updateFilterSelection chart-filter-handler allSelected is true");
      // Toggle OFF: Remove all filters
      filterKeys.forEach((key, index) => {
        console.log("lclick 28 inside updateFilterSelection chart-filter-handler filterKeys.forEach loop");
        const isLast = index === filterKeys.length - 1;
        if (isLast) {
          // Pass listener so only targeted charts reload, not ALL charts
          this.globalFilterService.resetFilterSelection(key, false, listener);
        } else {
          this.globalFilterService.deleteKey(key, false);
        }
      });
    } else {
      console.log("lclick 27 inside updateFilterSelection chart-filter-handler allSelected is false");
      // Toggle ON: Update all filters
      filterKeys.forEach((key, index) => {
        console.log("lclick 29 inside updateFilterSelection chart-filter-handler filterKeys.forEach loop");
        const val = keyValues[key];
        const isLast = index === filterKeys.length - 1;
        // We call updateFilterSelection for each key individually.
        // emit only on last.
        // Pass 'listener' to respect dashboard config (targeted updates).
        this.globalFilterService.updateFilterSelection(
          key,
          val,
          false,
          data.widgetId,
          isLast,
          listener,
        );
      });
    }
  }
}
