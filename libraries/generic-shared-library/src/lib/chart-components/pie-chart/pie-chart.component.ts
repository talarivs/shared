import { AfterViewInit, Component, inject, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subject, Subscription, of } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ChartFilterHandlerService } from '../../shared-services/chart-filter-handler.service';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';
import { buildConfigurableTooltipFormatter, buildLegendSelectedState } from '../../utils/chart.utils';
import { buildLegendSyncData, findIndicesByNames, matchValue, MatchMode } from '../../utils/filter.utils';
import { getColorsForIndices, findIndicesByColors, ColorConfig } from '../../utils/color.utils';

@Component({
  selector: 'app-pie-chart',
  templateUrl: './pie-chart.component.html',
  styleUrls: ['./pie-chart.component.scss'],
})
export class PieChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  protected myChart!: echarts.ECharts;
  protected resizeHandler = () => this.myChart?.resize();

  protected configService = inject(ConfigService);
  protected globalFilterService = inject(GlobalFilterService);
  protected chartFilterHandler = inject(ChartFilterHandlerService);
  protected responsiveLayoutService = inject(ResponsiveLayoutService);
  protected reflowSub?: Subscription;
  protected unSubscribe$: Subject<void> = new Subject();
  protected filterSub?: Subscription;

  protected allSliceNames: string[] = [];
  protected currentlySelectedIndices: number[] = [];
  protected isInternalLegendChange = false;

  constructor() {}

  ngAfterViewInit(): void {
    this.loadAndRenderChart()?.subscribe({
      next: (res: any) => {
        if (!res) return;
        this.renderChart(this.extractChartData(res));
        this.addResizeListener();
      },
      error: () => {
        this.myChart.showLoading();
      },
    });

    this.filterSub = this.globalFilterService.filter$
      .pipe(
        takeUntil(this.unSubscribe$),
        switchMap((filters: any) => {
          if (!this.chartFilterHandler.shouldReload(filters, this.data?.widgetId)) {
            return of(null);
          }

          // Handle legendSync (visual dimming)
          if (filters?.legendSync) {
            this.handleExternalLegendSync(filters);
            if (filters.isCategoryFilter) {
              return this.loadAndRenderChart(filters) || of(null);
            }
            return of(null);
          }

          // Only clear selection on global dropdown change (no widgetId).
          // Preserve selection when another chart triggers a filter update.
          if (!filters?.widgetId) {
            this.currentlySelectedIndices = [];
            if (this.myChart) {
              this.selectLegendsByIndices([]); // reset legend visual state
            }
          }
          return this.loadAndRenderChart(filters) || of(null);
        }),
      )
      .subscribe({
        next: (res: any) => {
          if (!res) return;
          this.renderChart(this.extractChartData(res));
          this.addResizeListener();
        },
        error: () => {
          this.myChart.showLoading();
        },
      });

    this.reflowSub = this.responsiveLayoutService.reflow$.subscribe(() => {
      this.myChart?.resize();
    });
  }

  protected loadAndRenderChart(filters?: any): any {
    const chartDom = document.getElementById(this.data.widgetId);
    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }

    this.myChart.showLoading();

    return this.configService.getConfig(this.data.apiUrl, this.data, filters);
  }

  protected extractChartData(res: any): { name: string; value: number }[] | undefined {
    const dataKey = this.data?.dataKey;
    const categoryKey = this.data?.categoryKey;
    const valueKey = this.data?.valueKey;

    // New platform format: res[dataKey] is a flat array
    if (dataKey && Array.isArray(res?.[dataKey])) {
      const flatData = res[dataKey];
      return flatData.map((item: any) => ({
        name: String(item[categoryKey || 'name'] ?? ''),
        value: Number(item[valueKey || 'value'] ?? 0),
      }));
    }

    // Old format: res.data is array of { name, value }
    if (Array.isArray(res?.data)) {
      return res.data;
    }

    // Direct format: res itself is array
    if (Array.isArray(res)) {
      return res;
    }

    return undefined;
  }

  protected renderChart(chartData?: { name: string; value: number }[]): void {
    // Extract slice names for cross-filtering
    this.allSliceNames = (chartData || []).map((item) => item.name);

    const option = {
      title: {
        left: 'center',
      },
      tooltip: {
        trigger: 'item',
        appendToBody: true,
        formatter: buildConfigurableTooltipFormatter(this.data?.chartConfig?.tooltip) || '{a} <br/>{b} : {c} ({d}%)',
      },
      legend: {
        orient: 'vertical',
        left: 'left',
      },
      series: [
        {
          name: this.data.title || '',
          type: 'pie',
          radius: '50%',
          data: chartData,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
        },
      ],
    };

    this.myChart.setOption(option);
    setTimeout(() => {
      this.myChart.hideLoading();
    }, 1000);

    // Re-apply active visual selection after data reload
    if (this.currentlySelectedIndices.length > 0) {
      this.selectLegendsByIndices(this.currentlySelectedIndices);
    }

    this.setupChartClickEvent();
    this.setupLegendClickEvent();
  }

  protected addResizeListener(): void {
    window.addEventListener('resize', this.resizeHandler);
  }

  protected setupChartClickEvent(): void {
    this.myChart.off('click');
    this.myChart.on('click', (params: any) => {
      if (this.data?.enableLabelClick || this.data?.enableLegendClick) {
        // handleSliceClick already broadcasts legendSync + updates filter via updateFilterWithLegendKey
        this.handleSliceClick(params.name);
      } else {
        this.updateFilterSelection(params);
      }
    });
  }

  protected setupLegendClickEvent(): void {
    this.myChart.off('legendselectchanged');
    this.myChart.on('legendselectchanged', (params: any) => {
      if (this.isInternalLegendChange) return;
      if (this.data?.enableLegendClick) {
        this.handleLegendClick(params);
      } else {
        // enableLegendClick: false → block ECharts default toggle
        this.isInternalLegendChange = true;
        const action = params.selected[params.name] ? 'legendUnSelect' : 'legendSelect';
        this.myChart.dispatchAction({ type: action, name: params.name });
        this.isInternalLegendChange = false;
      }
    });
  }

  protected handleSliceClick(clickedName: string): void {
    if (!clickedName) return;

    const clickedIndex = this.allSliceNames.indexOf(clickedName);
    if (clickedIndex === -1) return;

    if (this.data?.isMultiSelect) {
      // Multiselect: toggle index in/out of selection
      const pos = this.currentlySelectedIndices.indexOf(clickedIndex);
      if (pos === -1) {
        this.currentlySelectedIndices = [...this.currentlySelectedIndices, clickedIndex];
      } else {
        this.currentlySelectedIndices = this.currentlySelectedIndices.filter(i => i !== clickedIndex);
      }
    } else {
      // Single-select: toggle same slice off, or replace selection
      if (this.currentlySelectedIndices.length === 1 && this.currentlySelectedIndices[0] === clickedIndex) {
        this.currentlySelectedIndices = [];
      } else {
        this.currentlySelectedIndices = [clickedIndex];
      }
    }

    if (this.currentlySelectedIndices.length === 0) {
      this.selectLegendsByIndices([]);
      this.broadcastLegendSync([]);
      this.updateFilterWithLegendKey([]);
    } else {
      this.selectLegendsByIndices(this.currentlySelectedIndices);
      this.broadcastLegendSync(this.currentlySelectedIndices);
      this.updateFilterWithLegendKey(this.currentlySelectedIndices.map(i => this.allSliceNames[i]));
    }
  }

  protected handleLegendClick(params: any): void {
    const clickedName = params.name;
    const clickedIndex = this.allSliceNames.indexOf(clickedName);
    if (clickedIndex === -1) return;

    this.isInternalLegendChange = true;

    if (this.data?.isMultiSelect) {
      // Multiselect: toggle index in/out of selection
      const pos = this.currentlySelectedIndices.indexOf(clickedIndex);
      if (pos === -1) {
        this.currentlySelectedIndices = [...this.currentlySelectedIndices, clickedIndex];
      } else {
        this.currentlySelectedIndices = this.currentlySelectedIndices.filter(i => i !== clickedIndex);
      }
    } else {
      // Single-select: toggle same legend off, or replace selection
      if (this.currentlySelectedIndices.length === 1 && this.currentlySelectedIndices[0] === clickedIndex) {
        this.currentlySelectedIndices = [];
      } else {
        this.currentlySelectedIndices = [clickedIndex];
      }
    }

    if (this.currentlySelectedIndices.length === 0) {
      this.selectLegendsByIndices([]);
      this.broadcastLegendSync([]);
      this.updateFilterWithLegendKey([]);
    } else {
      this.selectLegendsByIndices(this.currentlySelectedIndices);
      this.broadcastLegendSync(this.currentlySelectedIndices);
      this.updateFilterWithLegendKey(this.currentlySelectedIndices.map(i => this.allSliceNames[i]));
    }

    this.isInternalLegendChange = false;
  }

  protected broadcastLegendSync(selectedIndices: number[]): void {
    const listenerConfig =
      this.data?.legendListener ||
      this.data?.legendListner ||
      this.data?.filterListener ||
      this.data?.filterListner;

    const selectedColors = this.getColorsForSelectedIndices(selectedIndices);
    const colorSyncEnabled = this.data?.chartConfig?.colorSyncEnabled === true;
    const legendKey = this.data?.legendKey || this.data?.legendFilterKey || this.data?.legendFilterkey || this.data?.filterKey;

    const filterData = buildLegendSyncData(
      selectedIndices,
      this.allSliceNames,
      this.data.widgetId,
      listenerConfig,
      { colorSyncEnabled, selectedColors, legendKey },
    );

    (this.globalFilterService as any).filterSubject.next(filterData);
  }

  protected getColorsForSelectedIndices(indices: number[]): string[] {
    const config = this.data?.chartConfig || {};
    const colorConfig: ColorConfig = {
      colorMap: config.colorMap || {},
      topNColorsByStackPosition: config.topNColorsByStackPosition || [],
    };
    return getColorsForIndices(indices, this.allSliceNames, colorConfig);
  }

  protected updateFilterWithLegendKey(names: string[]): void {
    try {
      const legendListener = this.data?.legendListener || this.data?.legendListner;
      const legendFilterKey = this.data?.legendKey || this.data?.filterKey;
      const cloned = legendListener
        ? {
            ...this.data,
            filterListener: legendListener,
            ...(legendFilterKey ? { filterKey: legendFilterKey } : {}),
          }
        : this.data;
      this.chartFilterHandler.updateFilterSelection(
        cloned,
        names.length === 0 ? [] : names.length === 1 ? names[0] : names,
      );
    } catch (e) {}
  }

  protected handleExternalLegendSync(filters: any): void {
    if (filters.sourceWidgetId === this.data?.widgetId) return;
    if (!this.myChart || !this.allSliceNames.length) return;

    // Reset if empty selection — but only if source shares the same legendKey.
    // Different legendKey = different filter dimension; preserve our own selection.
    if (filters.selectedLegends?.length === 0 && filters.selectedIndices?.length === 0) {
      const myLegendKey = this.data?.legendKey || this.data?.legendFilterKey || this.data?.legendFilterkey || this.data?.filterKey;
      const sourceLegendKey = filters.legendKey;
      if (!sourceLegendKey || sourceLegendKey === myLegendKey) {
        this.currentlySelectedIndices = [];
        this.selectLegendsByIndices([]);
      }
      return;
    }

    const useColorSync = filters.colorSyncEnabled && filters.selectedColors?.length > 0;
    const isNameBasedFilter =
      !filters.isCategoryFilter &&
      filters.selectedLegends?.length > 0 &&
      (!filters.selectedIndices || filters.selectedIndices.length === 0);

    if (useColorSync) {
      this.syncByColor(filters.selectedColors, filters.sourceWidgetId);
    } else if (isNameBasedFilter) {
      this.syncByName(filters.selectedLegends, filters.sourceWidgetId);
    } else if (filters.selectedLegends?.length > 0) {
      // Category filter or legend name match
      this.syncByName(filters.selectedLegends, filters.sourceWidgetId);
    } else {
      this.syncByIndex(filters.selectedIndices || [], filters.sourceWidgetId);
    }
  }

  protected syncByColor(selectedColors: string[], sourceWidgetId: string): void {
    if (sourceWidgetId === this.data?.widgetId) return;
    const config = this.data?.chartConfig || {};
    const colorConfig: ColorConfig = {
      colorMap: config.colorMap || {},
      topNColorsByStackPosition: config.topNColorsByStackPosition || [],
    };
    const matchingIndices = findIndicesByColors(selectedColors, this.allSliceNames, colorConfig);
    // No match means different data domains — preserve current selection
    if (matchingIndices.length === 0) return;
    this.currentlySelectedIndices = matchingIndices;
    this.selectLegendsByIndices(matchingIndices);
  }

  protected syncByName(selectedLegends: string[], sourceWidgetId: string): void {
    if (sourceWidgetId === this.data?.widgetId) return;
    const matchingIndices = findIndicesByNames(this.allSliceNames, selectedLegends);
    // No match means different data domains — preserve current selection
    if (matchingIndices.length === 0) return;
    this.currentlySelectedIndices = matchingIndices;
    this.selectLegendsByIndices(matchingIndices);
  }

  protected syncByIndex(selectedIndices: number[], sourceWidgetId: string): void {
    if (sourceWidgetId === this.data?.widgetId) return;
    this.currentlySelectedIndices = selectedIndices;
    this.selectLegendsByIndices(selectedIndices);
  }

  protected selectLegendsByIndices(selectedIndices: number[]): void {
    if (!this.myChart) return;

    this.isInternalLegendChange = true;
    const selected = buildLegendSelectedState(this.allSliceNames, selectedIndices);
    this.myChart.setOption({ legend: { selected } });
    this.isInternalLegendChange = false;
  }

  protected updateFilterSelection(params: any): void {
    this.chartFilterHandler.updateFilterSelection(this.data, params.name);
  }

  ngOnDestroy(): void {
    this.reflowSub?.unsubscribe();
    this.filterSub?.unsubscribe();
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
    window.removeEventListener('resize', this.resizeHandler);
    this.myChart?.dispose();
  }
}
