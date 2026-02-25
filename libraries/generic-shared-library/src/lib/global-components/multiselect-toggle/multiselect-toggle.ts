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
    console.log("kjevfiwefw");
    if (changes['optionsMap']) {
      this.applyDynamicOptions();
    }
  }

  ngOnInit(): void {

    if (Array.isArray(this.data?.groups) && this.data?.groups.length > 0) {
      this.groups = this.data.groups;
      this.normalizeSubRegionTitle();
      this.initialGroups = JSON.parse(JSON.stringify(this.groups));
      this.applyDynamicOptions();
      this.subscribeToFilterReset();
      return;
    }

    const url = this.data?.dataUrl || this.dataUrl;
    console.log('kjevfiwefw 6');
    this.http.get<ToggleGroupResponse>(url).subscribe({
      next: (response) => {
        if (Array.isArray(response?.groups) && response.groups.length > 0) {
          this.groups = response.groups;
          this.normalizeSubRegionTitle();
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
    console.log("kjevfiwefw 5");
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
    console.log("kjevfiwefw 2");
    const selected = this.selectedByGroup.get(groupTitle) ?? new Set<string>();
    if (selected.has(option)) {
      selected.delete(option);
    } else {
      selected.add(option);
    }
    this.selectedByGroup.set(groupTitle, selected);
    console.log('kjevfiwefw 3.1 group', groupTitle);
    const group = this.groups.find((item) => item.title === groupTitle);
    const filterKey = this.resolveFilterKey(group);
    console.log("kjevfiwefw 3.5", filterKey);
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
    let payloadValues = selectedValues.map(v => {
      if (typeof v !== 'string') return v;
      const norm = v.trim().toLowerCase();
      return TARGET_UPPER_KEYS.includes(norm) ? v.toUpperCase() : v;
    });


    if (filterKey === 'sub_region') {
      const EXPAND: Record<string, string[]> = {
        AME: ['AFRICA', 'MIDDLE EAST'],
        CIS: ['CIS - AME', 'CIS - Europe'],
      };

      // Expand + dedupe
      const expanded = payloadValues.flatMap(v => {
        if (typeof v !== 'string') return [String(v)];
        return EXPAND[v] ?? [v];
      });

      payloadValues = Array.from(new Set(expanded));
    }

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

    console.log("kjevfiwefw 3");
    if (!this.optionsMap || Object.keys(this.optionsMap).length === 0) {
      return;
    }

    this.groups = this.groups.map((group) => {
      // const key = this.resolveFilterKey(group);
      // const dynamicOptions = this.optionsMap[key];

      const key = this.resolveFilterKey(group);
      const dynamicOptions = this.optionsMap[this.resolveOptionsMapKey(group)];


      if (Array.isArray(dynamicOptions) && dynamicOptions.length > 0) {
        // Find the matching initial group to preserve original casing
        // const initialGroup = this.initialGroups.find(ig => this.resolveFilterKey(ig) === key);
        const initialGroup = this.initialGroups.find(ig => this.resolveOptionsMapKey(ig) === this.resolveOptionsMapKey(group));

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

  private resolveOptionsMapKey(group?: ToggleGroup): string {
    const filterKey = this.resolveFilterKey(group);
    return filterKey === 'sub_region' ? 'region' : filterKey;
  }

  private normalizeSubRegionTitle(): void {
    this.groups = this.groups.map(g => {
      const normalizedTitle = (g.title || '').trim().toLowerCase();
      if (normalizedTitle === 'sub region' || normalizedTitle === 'sub_region') {
        return { ...g, title: 'Region', key: 'sub_region' }; // UI shows Region, payload stays sub_region
      }
      return g;
    });
  }

  private resolveFilterKey(group?: ToggleGroup): string {
    console.log("kjevfiwefw 4");
    if (!group) {
      return '';
    }

    if (group.key) {
      console.log("kjevfiwefw 4.1", group.key);
      return group.key;
    }

    const normalizedTitle = group.title.toLowerCase().replace(/\s+/g, '_');
    if (normalizedTitle === 'engine_family') {
      return 'engine_family';
    }
    if (normalizedTitle === 'sub_region') {
      return 'sub_region';
    }

    return normalizedTitle;
  }

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
  }

}
