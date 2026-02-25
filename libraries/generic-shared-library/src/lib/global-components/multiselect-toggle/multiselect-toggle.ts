import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { Subject, takeUntil } from 'rxjs';

type ToggleGroup = {
  title: string;
  key?: string;
  options: string[];
};

type ToggleGroupResponse = {
  groups: ToggleGroup[];
};

@Component({
  selector: 'multiselect-toggle',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './multiselect-toggle.html',
  styleUrl: './multiselect-toggle.css'
})
export class MultiselectToggle implements OnInit, OnChanges, OnDestroy {
  @Input() data?: { dataUrl?: string; groups?: ToggleGroup[]; isQueryParam?: boolean };
  @Input() optionsMap: Record<string, string[]> = {};
  @Input() dataUrl = '/assets/multiselect-toggle-data/multiselect-toggle.json';
  @Input() groups: ToggleGroup[] = [
    {
      title: 'Region',
      options: ['AME', 'CHINA', 'CIS', 'EUROPE', 'INDIA', 'Latin America', 'NESEA', 'North America', 'South Pacific'],
    },
    {
      title: 'Segment',
      options: ['Defense', 'Marine', 'Mining', 'Oil & Gas', 'PowerGen', 'Rail'],
    },
  ];

  private initialGroups: ToggleGroup[] = [];
  private unSubscribe$ = new Subject<void>();
  private selectedByGroup = new Map<string, Set<string>>();

  constructor(
    private http: HttpClient,
    private globalFilterService: GlobalFilterService,
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['optionsMap']) {
      this.applyDynamicOptions();
    }
  }

  ngOnInit(): void {
    if (Array.isArray(this.data?.groups) && this.data?.groups.length > 0) {
      this.groups = this.data.groups;
      this.initialGroups = JSON.parse(JSON.stringify(this.groups));
      this.applyDynamicOptions();
      this.subscribeToFilterReset();
      return;
    }

    const url = this.data?.dataUrl || this.dataUrl;
    this.http.get<ToggleGroupResponse>(url).subscribe({
      next: (response) => {
        if (Array.isArray(response?.groups) && response.groups.length > 0) {
          this.groups = response.groups;
          this.initialGroups = JSON.parse(JSON.stringify(this.groups));
          this.applyDynamicOptions();
        }
      },
      error: () => {
      },
    });

    this.subscribeToFilterReset();
  }

  private subscribeToFilterReset(): void {
    this.globalFilterService.filter$
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe((filters) => {
        if (filters &&
          Object.keys(filters.queryParams || {}).length === 0 &&
          Object.keys(filters.requestParams || {}).length === 0) {
          // Clear internal selection state on reset
          this.selectedByGroup.clear();
        }
      });
  }

  toggleOption(groupTitle: string, option: string): void {
    const selected = this.selectedByGroup.get(groupTitle) ?? new Set<string>();
    if (selected.has(option)) {
      selected.delete(option);
    } else {
      selected.add(option);
    }
    this.selectedByGroup.set(groupTitle, selected);

    const group = this.groups.find((item) => item.title === groupTitle);
    const filterKey = this.resolveFilterKey(group);
    if (!filterKey) {
      return;
    }

    const selectedValues = Array.from(selected);
    this.globalFilterService.activeFilter = filterKey;

    if (selectedValues.length === 0) {
      this.globalFilterService.resetFilterSelection(filterKey, this.data?.isQueryParam === true);
      return;
    }

    // Uppercase only specific region labels for the payload, keep UI labels unchanged
    const TARGET_UPPER_KEYS = ['latin america', 'north america', 'south pacific'];
    const payloadValues = selectedValues.map(v => {
      if (typeof v !== 'string') return v;
      const norm = v.trim().toLowerCase();
      return TARGET_UPPER_KEYS.includes(norm) ? v.toUpperCase() : v;
    });

    this.globalFilterService.updateFilterSelection(
      filterKey,
      payloadValues,
      this.data?.isQueryParam === true,
    );
  }

  isSelected(groupTitle: string, option: string): boolean {
    return this.selectedByGroup.get(groupTitle)?.has(option) ?? false;
  }

  private applyDynamicOptions(): void {
    if (!this.optionsMap || Object.keys(this.optionsMap).length === 0) {
      return;
    }

    this.groups = this.groups.map((group) => {
      const key = this.resolveFilterKey(group);
      const dynamicOptions = this.optionsMap[key];

      if (Array.isArray(dynamicOptions) && dynamicOptions.length > 0) {
        // Find the matching initial group to preserve original casing
        const initialGroup = this.initialGroups.find(ig => this.resolveFilterKey(ig) === key);
        const processedOptions = dynamicOptions.map(opt => {
          if (initialGroup) {
            // Find a match in the original options, ignoring case
            const originalMatch = initialGroup.options.find(
              orig => orig.toLowerCase() === opt.toLowerCase()
            );
            return originalMatch || opt;
          }
          return opt;
        });

        return {
          ...group,
          options: processedOptions,
        };
      }

      return group;
    });
  }

  private resolveFilterKey(group?: ToggleGroup): string {
    if (!group) {
      return '';
    }

    if (group.key) {
      return group.key;
    }

    const normalizedTitle = group.title.toLowerCase().replace(/\s+/g, '_');
    if (normalizedTitle === 'engine_family') {
      return 'engine_family';
    }

    return normalizedTitle;
  }

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
  }

}
