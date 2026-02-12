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
   * 1. If filterListener is NOT present in the event, return true (default behavior: all widgets update).
   * 2. If filterListener IS present, return true only if this widgetId is in the list.
   */
  shouldReload(filters: any, widgetId: string): boolean {
    if (filters?.filterListener) {
      const listeners = filters.filterListener.split(',').map((s: string) => s.trim());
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
  updateFilterSelection(data: any, name: string | any[]): void {
    if (!data?.filterKey) return;

    // Support both spellings: filterListener and filterListner
    const listener = data?.filterListener || data?.filterListner;

    // Pass keys directly to service (service now handles multiple keys)
    this.globalFilterService.updateFilterSelection(
      data.filterKey,
      Array.isArray(name) ? name : [name], // Ensure value is array
      false,
      data.widgetId,
      true,
      listener,
    );
  }
}
