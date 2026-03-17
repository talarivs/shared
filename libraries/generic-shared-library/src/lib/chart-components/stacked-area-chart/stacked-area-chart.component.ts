import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, inject, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subject, Subscription, of } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ChartFilterHandlerService } from '../../shared-services/chart-filter-handler.service';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';
import {
  buildConfigurableTooltipFormatter,
  buildConfigurableAxisLabel,
  buildLegendSelectedState,
  applyOpacityToSeries,
  resetSeriesOpacity,
} from '../../utils/chart.utils';
import {
  getSeriesColor,
  getColorsForIndices,
  findIndicesByColors,
  ColorConfig,
} from '../../utils/color.utils';
import {
  buildLegendSyncData,
  buildCategoryFilterData,
  matchValue,
  findIndicesByNames,
  MatchMode,
} from '../../utils/filter.utils';
import { buildSecondaryXAxisOption, buildSecondaryYAxisOption, getDoubleAxisGridAdjustments, extractGroupFromCategory } from '../../utils/axis.utils';

@Component({
  selector: 'app-stacked-area-chart',
  imports: [CommonModule],
  templateUrl: './stacked-area-chart.component.html',
  styleUrl: './stacked-area-chart.component.scss',
})
export class StackedAreaChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  protected myChart!: echarts.ECharts;
  protected responsiveLayoutService = inject(ResponsiveLayoutService);
  protected reflowSub?: Subscription;
  protected filterSub?: Subscription;
  protected unSubscribe$: Subject<void> = new Subject();
  protected allSeriesNames: string[] = [];
  protected allCategories: string[] = [];
  protected isInternalLegendChange = false;
  protected selectedCategories: string[] = [];
  protected currentlySelectedIndices: number[] = [];

  constructor(
    protected configService: ConfigService,
    protected globalFilterService: GlobalFilterService,
    protected chartFilterHandler: ChartFilterHandlerService,
  ) {}

  ngAfterViewInit(): void {
    this.loadAndRenderChart()?.subscribe({
      next: (res: any) => {
        if (!res) return;
        this.renderChart(this.extractChartData(res));
        this.addResizeListener();
      },
      error: () => {
        this.myChart?.showLoading();
      },
    });

    this.filterSub = this.globalFilterService.filter$
      .pipe(
        takeUntil(this.unSubscribe$),
        switchMap((filters: any) => {
          if (!this.chartFilterHandler.shouldReload(filters, this.data?.widgetId)) {
            return of(null);
          }
          if (filters?.legendSync) {
            this.handleExternalLegendSync(filters);
            if (filters.isCategoryFilter) {
              return this.loadAndRenderChart(filters) || of(null);
            }
            return of(null);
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
          this.myChart?.showLoading();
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

  protected extractChartData(res: any): { category: string[]; series: any[] } | undefined {
    const dataKey = this.data?.dataKey;
    const categoryKey = this.data?.categoryKey;
    const seriesKey = this.data?.seriesKey;
    const valueKey = this.data?.valueKey;

    // New platform format: flat array → group into { category, series }
    if (dataKey && Array.isArray(res?.[dataKey])) {
      const flatData = res[dataKey];
      const categories = [...new Set(flatData.map((item: any) => String(item[categoryKey] ?? '')))];
      const seriesNames = [...new Set(flatData.map((item: any) => String(item[seriesKey] ?? '')))];

      const series = seriesNames.map((name: string) => {
        const values = categories.map((cat: string) => {
          const match = flatData.find((item: any) => String(item[categoryKey]) === cat && String(item[seriesKey]) === name);
          return match ? Number(match[valueKey] ?? 0) : 0;
        });
        return { name, type: 'line', stack: 'Total', areaStyle: {}, value: values };
      });

      return { category: categories as string[], series };
    }

    // Old format: res.data has { category, series }
    if (res?.data?.category && res?.data?.series) {
      return res.data;
    }

    // Direct format
    if (res?.category && res?.series) {
      return res;
    }

    return undefined;
  }

  protected renderChart(chartData?: { category: string[]; series: any[] }): void {
    if (!chartData) return;

    const config = this.data?.chartConfig || {};
    const series = chartData.series.map((s: any) => ({
      name: s.name,
      type: s.type || 'line',
      stack: s.stack || 'Total',
      areaStyle: s.areaStyle || {},
      emphasis: { focus: 'series' },
      data: s.value,
    }));

    // Store for cross-filtering
    this.allSeriesNames = series.map((s) => s.name);
    this.allCategories = chartData.category || [];

    // Color consistency
    const colorConfig: ColorConfig = {
      colorMap: config.colorMap || {},
      topNColorsByStackPosition: config.topNColorsByStackPosition || [],
    };
    const coloredSeries = series.map((s, index) => {
      let seriesColor = getSeriesColor(index, s.name, colorConfig);
      if (this.data?.enableColorConsistency) {
        const globalColor = this.chartFilterHandler.getItemColor(s.name);
        if (globalColor) {
          seriesColor = globalColor;
        } else if (seriesColor) {
          this.chartFilterHandler.registerItemColor(s.name, seriesColor);
        }
      }
      return { ...s, ...(seriesColor ? { itemStyle: { color: seriesColor }, lineStyle: { color: seriesColor }, areaStyle: { ...s.areaStyle, color: seriesColor } } : {}) };
    });

    const tooltipCfg = this.data?.chartConfig?.tooltip;
    const formatter = buildConfigurableTooltipFormatter(tooltipCfg);

    const categories = this.allCategories;
    const gridAdj = getDoubleAxisGridAdjustments(this.data);

    // Build primary x-axis
    const primaryXAxis: any = { type: 'category', boundaryGap: false, triggerEvent: true };
    const secondaryX = buildSecondaryXAxisOption(this.data, categories);
    const xAxisOption = secondaryX ? [primaryXAxis, secondaryX.axis] : primaryXAxis;

    // Build primary y-axis
    const primaryYAxis: any = {
      type: 'value',
      ...(buildConfigurableAxisLabel(this.data?.chartConfig?.yAxis)
        ? { axisLabel: buildConfigurableAxisLabel(this.data?.chartConfig?.yAxis) }
        : {}),
    };
    const secondaryY = buildSecondaryYAxisOption(this.data);
    const yAxisOption = secondaryY ? [primaryYAxis, secondaryY] : primaryYAxis;

    const option = {
      tooltip: {
        trigger: tooltipCfg?.trigger || 'axis',
        appendToBody: true,
        ...(formatter ? { formatter } : {}),
      },
      legend: {
        data: series.map((s) => s.name),
        bottom: 0,
        type: 'scroll',
      },
      grid: {
        left: '3%',
        right: `${4 + gridAdj.extraRight}%`,
        bottom: `${20 + gridAdj.extraBottom}%`,
        containLabel: true,
      },
      xAxis: xAxisOption,
      yAxis: yAxisOption,
      series: coloredSeries,
    };

    this.myChart.setOption(option, true);
    this.myChart.hideLoading();

    // Re-apply selections after data reload
    if (this.currentlySelectedIndices.length > 0) {
      this.selectLegendsByIndices(this.currentlySelectedIndices);
    } else if (this.selectedCategories.length > 0) {
      this.highlightCategories(this.selectedCategories);
    }

    this.setupChartClickEvent();
    this.setupLegendClickEvent();
  }

  protected setupChartClickEvent(): void {
    this.myChart.off('click');
    this.myChart.on('click', (params: any) => {
      if (params.componentType === 'xAxis') {
        const axisIndex = params.xAxisIndex ?? params.axisIndex ?? 0;
        if (axisIndex === 1 && this.data?.enableDoubleXAxis && this.data?.enableXAxis2Click) {
          this.chartFilterHandler.handleDoubleXAxisClick(this.data, params.value);
          this.highlightByGroup(params.value);
        } else if (this.data?.enableLabelClick) {
          this.handleXAxisLabelClick(params);
        }
      } else if (params.componentType === 'yAxis') {
        const axisIndex = params.yAxisIndex ?? 0;
        if (axisIndex === 1 && this.data?.enableDoubleYAxis && this.data?.enableYAxis2Click) {
          this.chartFilterHandler.handleDoubleYAxisClick(this.data, params.value);
        }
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
        this.updateLegendFilterSelection(params);
      } else {
        this.isInternalLegendChange = true;
        const action = params.selected[params.name] ? 'legendUnSelect' : 'legendSelect';
        this.myChart.dispatchAction({ type: action, name: params.name });
        this.isInternalLegendChange = false;
      }
    });
  }

  protected handleXAxisLabelClick(params: any): void {
    const clickedCategory = params.value;
    if (!clickedCategory) return;

    if (this.data?.isMultiSelect) {
      // Multiselect: toggle category in/out of selection
      const pos = this.selectedCategories.indexOf(clickedCategory);
      if (pos === -1) {
        this.selectedCategories = [...this.selectedCategories, clickedCategory];
      } else {
        this.selectedCategories = this.selectedCategories.filter(c => c !== clickedCategory);
      }
    } else {
      // Single-select: toggle same category off, or replace selection
      if (this.selectedCategories.length === 1 && this.selectedCategories[0] === clickedCategory) {
        this.selectedCategories = [];
      } else {
        this.selectedCategories = [clickedCategory];
      }
    }

    this.currentlySelectedIndices = [];
    this.selectLegendsByIndices([]);

    if (this.selectedCategories.length === 0) {
      this.resetCategoryHighlight();
      this.broadcastCategoryFilter([]);
    } else {
      this.highlightCategories(this.selectedCategories);
      this.broadcastCategoryFilter(this.selectedCategories);
    }
  }

  protected broadcastCategoryFilter(categories: string[]): void {
    const listenerConfig =
      this.data?.labelListener || this.data?.legendListener ||
      this.data?.filterListener || this.data?.filterListner;

    // Silently update filter state so the API call carries the labelKey param
    const labelKey = this.data?.labelKey || this.data?.filterKey;
    if (labelKey) {
      if (categories.length > 0) {
        this.globalFilterService.updateFilterSelection(
          labelKey, categories, false, this.data.widgetId, false, listenerConfig,
        );
      } else {
        this.globalFilterService.deleteKey(labelKey, false);
      }
    }

    // Single emission: legendSync enriched with current filter state
    const filterData = {
      ...this.globalFilterService.getCurrentFilters(),
      ...buildCategoryFilterData(categories, this.data.widgetId, listenerConfig, this.data?.labelKey || this.data?.legendKey || this.data?.filterKey),
    };
    (this.globalFilterService as any).filterSubject.next(filterData);
  }

  protected updateFilterSelection(params: any): void {
    const dataToPass = params.data && typeof params.data === 'object' ? params.data : params.name;
    this.chartFilterHandler.updateFilterSelection(this.data, dataToPass);
  }

  protected updateLegendFilterSelection(params: any): void {
    if (this.isInternalLegendChange) return;
    const clickedLegend = params.name;
    const clickedIndex = this.allSeriesNames.indexOf(clickedLegend);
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

    const legendListener = this.data?.legendListener || this.data?.legendListner;
    const legendFilterKey = this.data?.legendKey;
    const cloned = legendListener
      ? { ...this.data, filterListener: legendListener, ...(legendFilterKey ? { filterKey: legendFilterKey } : {}) }
      : this.data;

    if (this.currentlySelectedIndices.length === 0) {
      this.selectLegendsByIndices([]);
      this.broadcastLegendSync([]);
      try { this.chartFilterHandler.updateFilterSelection(cloned, []); } catch (e) {}
    } else {
      this.selectLegendsByIndices(this.currentlySelectedIndices);
      this.broadcastLegendSync(this.currentlySelectedIndices);
      try {
        const names = this.currentlySelectedIndices.map(i => this.allSeriesNames[i]);
        this.chartFilterHandler.updateFilterSelection(cloned, names.length === 1 ? names[0] : names);
      } catch (e) {}
    }

    this.isInternalLegendChange = false;
  }

  protected broadcastLegendSync(selectedIndices: number[]): void {
    const listenerConfig =
      this.data?.legendListener || this.data?.legendListner ||
      this.data?.filterListener || this.data?.filterListner;
    const selectedColors = this.getColorsForSelectedIndices(selectedIndices);
    const colorSyncEnabled = this.data?.chartConfig?.colorSyncEnabled === true;
    const legendKey = this.data?.legendKey || this.data?.legendFilterKey || this.data?.legendFilterkey || this.data?.filterKey;
    const filterData = buildLegendSyncData(
      selectedIndices, this.allSeriesNames, this.data.widgetId, listenerConfig,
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
    return getColorsForIndices(indices, this.allSeriesNames, colorConfig);
  }

  protected handleExternalLegendSync(filters: any): void {
    if (filters.sourceWidgetId === this.data?.widgetId) return;
    if (!this.myChart) return;

    // Reset if empty selection — but preserve own active selection if any.
    if (filters.selectedLegends?.length === 0 && filters.selectedIndices?.length === 0) {
      if (this.selectedCategories.length > 0) {
        this.highlightCategories(this.selectedCategories);
      } else if (this.currentlySelectedIndices.length > 0) {
        this.selectLegendsByIndices(this.currentlySelectedIndices);
      } else {
        this.resetCategoryHighlight();
        this.currentlySelectedIndices = [];
        this.selectLegendsByIndices([]);
      }
      return;
    }

    if (filters.isCategoryFilter && filters.selectedLegends?.length > 0) {
      this.handleCategoryFilter(filters.selectedLegends, filters.sourceWidgetId);
    } else if (this.allSeriesNames.length > 0) {
      this.resetCategoryHighlight();

      const useColorSync = filters.colorSyncEnabled && filters.selectedColors?.length > 0;
      const isNameBased = !filters.isCategoryFilter && filters.selectedLegends?.length > 0 &&
        (!filters.selectedIndices || filters.selectedIndices.length === 0);

      if (useColorSync) {
        const config = this.data?.chartConfig || {};
        const colorConfig: ColorConfig = { colorMap: config.colorMap || {}, topNColorsByStackPosition: config.topNColorsByStackPosition || [] };
        const matchingIndices = findIndicesByColors(filters.selectedColors, this.allSeriesNames, colorConfig);
        // No match means different data domains — preserve current selection
        if (matchingIndices.length > 0) {
          this.currentlySelectedIndices = matchingIndices;
          this.selectLegendsByIndices(matchingIndices);
        }
      } else if (isNameBased) {
        const matchingIndices = findIndicesByNames(this.allSeriesNames, filters.selectedLegends);
        // No match means different data domains — preserve current selection
        if (matchingIndices.length > 0) {
          this.currentlySelectedIndices = matchingIndices;
          this.selectLegendsByIndices(matchingIndices);
        }
      } else {
        this.currentlySelectedIndices = filters.selectedIndices || [];
        this.selectLegendsByIndices(filters.selectedIndices || []);
      }
    }
  }

  protected handleCategoryFilter(selectedLegends: string[], sourceWidgetId: string): void {
    if (sourceWidgetId === this.data?.widgetId) return;
    if (!this.myChart || !this.allCategories.length) return;
    if (selectedLegends.length === 0) { this.resetCategoryHighlight(); return; }
    const matchMode = (this.data?.chartConfig?.categoryMatchMode || 'contains') as MatchMode;
    const matchingCategories = this.allCategories.filter((cat: string) =>
      selectedLegends.some((legend: string) => matchValue(cat, legend, matchMode)),
    );
    if (matchingCategories.length > 0) {
      this.selectedCategories = matchingCategories;
      this.highlightCategories(matchingCategories);
    }
    // No match means different data domains — preserve current selection
  }

  protected selectLegendsByIndices(selectedIndices: number[]): void {
    if (!this.myChart) return;
    this.isInternalLegendChange = true;
    const selected = buildLegendSelectedState(this.allSeriesNames, selectedIndices);
    this.myChart.setOption({ legend: { selected } });
    this.isInternalLegendChange = false;
  }

  protected highlightByGroup(groupValue: string): void {
    if (!groupValue) return;

    const regexStr = this.data?.chartConfig?.xAxis2GroupRegex;
    const matchingCategories = this.allCategories.filter(
      (cat) => extractGroupFromCategory(cat, regexStr) === groupValue,
    );
    if (matchingCategories.length === 0) return;

    // Toggle: if all matching are already selected, deselect them
    const allAlreadySelected = matchingCategories.every((c) =>
      this.selectedCategories.includes(c),
    );

    if (allAlreadySelected) {
      this.selectedCategories = this.selectedCategories.filter(
        (c) => !matchingCategories.includes(c),
      );
    } else {
      const newSelection = [...this.selectedCategories];
      matchingCategories.forEach((c) => {
        if (!newSelection.includes(c)) newSelection.push(c);
      });
      this.selectedCategories = newSelection;
    }

    this.currentlySelectedIndices = [];
    this.selectLegendsByIndices([]);

    if (this.selectedCategories.length === 0) {
      this.resetCategoryHighlight();
    } else {
      this.highlightCategories(this.selectedCategories);
    }
  }

  protected highlightCategories(categories: string[]): void {
    if (!this.myChart) return;
    const option = this.myChart.getOption() as any;
    if (!option?.series) return;
    const categoryIndices = categories.map((cat: string) => this.allCategories.indexOf(cat)).filter((i: number) => i !== -1);
    const updatedSeries = applyOpacityToSeries(option.series, categoryIndices, 1, 0);
    this.myChart.setOption({ series: updatedSeries });
  }

  protected resetCategoryHighlight(): void {
    this.selectedCategories = [];
    if (!this.myChart) return;
    const option = this.myChart.getOption() as any;
    if (!option?.series) return;
    const updatedSeries = resetSeriesOpacity(option.series);
    this.myChart.setOption({ series: updatedSeries });
  }

  protected addResizeListener(): void {
    window.addEventListener('resize', this.handleResize);
  }

  protected handleResize = (): void => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    this.reflowSub?.unsubscribe();
    this.filterSub?.unsubscribe();
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
    window.removeEventListener('resize', this.handleResize);
    this.myChart?.dispose();
  }
}