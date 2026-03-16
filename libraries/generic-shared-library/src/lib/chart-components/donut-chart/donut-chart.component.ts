import {
  Component,
  Input,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  HostListener,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ChartFilterHandlerService } from '@shared-lib/shared-services/chart-filter-handler.service';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';
import { Subject, Subscription, takeUntil } from 'rxjs';
import { buildConfigurableTooltipFormatter } from '../../utils/chart.utils';
import { buildLegendSyncData, findIndicesByNames } from '../../utils/filter.utils';
import { getColorsForIndices, findIndicesByColors, ColorConfig } from '../../utils/color.utils';

interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

@Component({
  selector: 'app-donut-chart',
  standalone: true,
  imports: [CommonModule], 
  templateUrl: './donut-chart.component.html',
  styleUrls: ['./donut-chart.component.scss'],
})
export class DonutChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;

  statusData: Record<string, any> = {};

  @ViewChild('legendContainer')
  legendContainerRef!: ElementRef<HTMLDivElement>;

  private myChart!: echarts.ECharts;

  chartData: DonutSegment[] = [];

  showLeftArrow = false;
  showRightArrow = false;

  private responsiveLayoutService = inject(ResponsiveLayoutService);
  private reflowSub?: Subscription;

  protected unSubscribe$ = new Subject<void>();
  protected filterSub!: Subscription;
  protected selectedSegment: string | null = null;
  protected originalSeriesData: any[] = [];
  protected allSliceNames: string[] = [];
  protected currentlySelectedIndices: number[] = [];

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService,
    protected chartFilterHandler: ChartFilterHandlerService,
  ) { }

  ngAfterViewInit(): void {
    // Initial load
    this.loadAndRenderChart();

    this.reflowSub = this.responsiveLayoutService.reflow$.subscribe(() => this.myChart?.resize());

    this.filterSub = this.globalFilterService.filter$
      .pipe(takeUntil(this.unSubscribe$))
      .subscribe((filters: any) => {
        if (!this.chartFilterHandler.shouldReload(filters, this.data?.widgetId)) {
          return;
        }

        // Handle legendSync (visual dimming)
        if (filters?.legendSync) {
          this.handleExternalLegendSync(filters);
          if (filters.isCategoryFilter) {
            this.loadAndRenderChart(filters);
          }
          return;
        }

        this.selectedSegment = null;
        // Only clear selection on global dropdown change (no widgetId).
        // Preserve selection when another chart triggers a filter update.
        if (!filters?.widgetId) {
          this.currentlySelectedIndices = [];
        }
        this.loadAndRenderChart(filters);
      });
  }

  ngOnDestroy(): void {
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
    this.filterSub?.unsubscribe();
    this.reflowSub?.unsubscribe();
    this.myChart?.dispose();
  }

  @HostListener('window:resize')
  onResize() {
    this.myChart?.resize();
    this.updateArrowVisibility();
  }

  
  getStatusKey(scoreKey: string): string {
  return scoreKey.replace('_score', '_status');
}

  private loadAndRenderChart(filters?: any): void {
    this.configService.getConfig(this.data.apiUrl, this.data, filters).subscribe({
      next: (res) => {
        let chartData: DonutSegment[] = [];

        const raw = res?.responseList?.[0]?.['ui-data']?.[0]?.data;
        console.log("API RAW DATA:", raw);
        this.statusData = raw || {};

        if (raw && this.data?.mapping) {
          chartData = this.data.mapping.map((m: any) => ({
            label: m.label,
            value: raw[m.key] ?? 0,
            color: m.color
          }));
        }

        this.chartData = chartData;
        this.allSliceNames = chartData.map((seg) => seg.label);
        this.buildChart();

        setTimeout(() => this.updateArrowVisibility(), 0);
      },
      error: (err) => {
        console.error('Error loading donut chart data:', err);
      },
    });
  }

  private transformDonutData(
    rawData: any[],
    categoryKey: string,
    valueKey: string,
  ): DonutSegment[] {
    const defaultPalette = [
      '#5470c6',
      '#91cc75',
      '#fac858',
      '#ee6666',
      '#73c0de',
      '#3ba272',
      '#fc8452',
      '#9a60b4',
      '#ea7ccc',
    ];
    const colors = this.data?.colors || defaultPalette;
    const topNColors: string[] = this.data?.chartConfig?.topNColorsByStackPosition || [];
    const colorMap: { [k: string]: string } = this.data?.chartConfig?.colorMap || {};

    const getColor = (name: string, idx: number) => {
      if (topNColors && topNColors.length > idx && topNColors[idx]) return topNColors[idx];
      if (colorMap && colorMap[name]) return colorMap[name];
      return colors[idx % colors.length];
    };

    let transformedData = rawData.map((item, index) => ({
      label: item[categoryKey],
      value: item[valueKey] || 0,
      color: getColor(item[categoryKey], index),
    }));

    // Order the segments by value. Default to descending (largest first).
    // Respect explicit stackOrder in JSON: 'asc' for ascending, 'desc' for descending.
    const stackOrder = (this.data?.stackOrder || 'desc').toLowerCase();
    if (stackOrder === 'asc') {
      transformedData.sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
    } else {
      transformedData.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    }

    // Re-assign colors based on final sort order so palette maps to positions
    transformedData = transformedData.map((item, idx) => ({
      ...item,
      color: getColor(item.label, idx),
    }));

    return transformedData;
  }

  private buildChart(): void {
    if (!this.chartData?.length) return;

    const chartDom = document.getElementById(this.data?.widgetId);
    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }

    // Get the number of top partitions to show with labels (default to all if not specified)
    const topN = this.data?.top || this.chartData.length;

    const seriesData = this.chartData.map((seg, index) => {
      const dataItem: any = {
        value: seg.value,
        name: seg.label,
        itemStyle: { color: seg.color },
      };

      // Handle labels based on top N threshold
      if (index < topN) {
 dataItem.label = {
  show: true,
  position: 'inside',
  formatter: '{d}%',
  fontSize: 12,
  fontWeight: 'bold',
  color: '#fff',
  align: 'center',
  verticalAlign: 'middle'
};
      } else {
        // After N: hide label by default, show on hover
        dataItem.label = {
          show: false,
        };  
      }

      return dataItem;
    });

    const option: echarts.EChartsOption = {
      title: {
        text: 'Assessment\nScore',
        left: 'center',
        top: 'center',
        textStyle: {
          fontSize: 16,
          fontWeight: 'bold',
          lineHeight: 20,
          color: '#333'
        }
      },
      tooltip: {
        trigger: 'item',
        appendToBody: true,
        formatter: (() => {
          const tooltipCfg = this.data?.chartConfig?.tooltip;
          const configurableFormatter = buildConfigurableTooltipFormatter(tooltipCfg);
          if (configurableFormatter) return configurableFormatter;

          return (param: any) => {
            const categoryKey = this.data?.categoryKey || 'Category';
            const valueKey = this.data?.valueKey || 'Value';
            const value =
              typeof param.value === 'number' ? param.value.toLocaleString('en-US') : param.value;
            return `${categoryKey}: ${param.name}<br/>${valueKey}: ${value}`;
          };
        })(),
      },
      legend: {
        show: false, // disable default legend (using custom HTML legend)
      },
      series: [
  {
    name: this.data?.seriesName || this.data?.valueKey || '',
    type: 'pie',

    clockwise: true,
    startAngle: 90,

    radius: [this.data?.innerRadius || '30%', this.data?.outerRadius || '60%'], // slightly thicker donut
    center: ['50%', '50%'],

    data: seriesData,

    label: {                          // ✅ ADD THIS
      show: true,
      position: 'inside',
      formatter: '{d}%',
      fontSize: 12,
      fontWeight: 'bold',
      color: '#fff'
    },

    labelLine: {                      // ✅ ADD THIS
      show: false
    },

    minAngle: 6,                      // ✅ ensures small slices still show label

    avoidLabelOverlap: false,         // ✅ prevents pushing labels outside

    emphasis: {
      itemStyle: {
        shadowBlur: 15,
        shadowOffsetX: 0,
        shadowColor: 'rgba(0, 0, 0, 0.7)',
      },
      label: {
        show: false,
        position: 'center',
        formatter: '',
        fontSize: 14
      }
    }
  }
],
    };

    this.myChart.setOption(option);
    this.originalSeriesData = JSON.parse(JSON.stringify(seriesData));

    // Re-apply active visual selection after data reload
    if (this.currentlySelectedIndices.length > 0) {
      this.dimNonSelectedSlices(this.currentlySelectedIndices);
    }

    if (this.data?.filterKey) {
      this.setupChartClickEvent();
    }
    // Ensure chart resizes after flex layout is computed
    setTimeout(() => this.myChart?.resize(), 0);
  }

  protected setupChartClickEvent(): void {
    this.myChart.off('click');
    this.myChart.on('click', (params: any) => {
      const clickedName = params.name;
      if (!clickedName) return;

      if (this.data?.enableLegendClick || this.data?.enableLabelClick) {
        // handleSliceClick already broadcasts legendSync + updates filter via updateFilterWithLegendKey
        this.handleSliceClick(clickedName);
      } else {
        this.chartFilterHandler.updateFilterSelection(this.data, clickedName);
      }
    });
  }

  // Legend item click handler (called from template)
  onLegendItemClick(item: DonutSegment): void {
    if (!this.data?.enableLegendClick) return;
    this.handleSliceClick(item.label);
  }

  protected handleSliceClick(clickedName: string): void {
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
      this.resetHighlight();
      this.broadcastLegendSync([]);
      this.updateFilterWithLegendKey([]);
    } else {
      this.dimNonSelectedSlices(this.currentlySelectedIndices);
      this.broadcastLegendSync(this.currentlySelectedIndices);
      this.updateFilterWithLegendKey(this.currentlySelectedIndices.map(i => this.allSliceNames[i]));
    }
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
        this.resetHighlight();
      }
      return;
    }

    const useColorSync = filters.colorSyncEnabled && filters.selectedColors?.length > 0;
    const isNameBasedFilter =
      !filters.isCategoryFilter &&
      filters.selectedLegends?.length > 0 &&
      (!filters.selectedIndices || filters.selectedIndices.length === 0);

    if (useColorSync) {
      const config = this.data?.chartConfig || {};
      const colorConfig: ColorConfig = {
        colorMap: config.colorMap || {},
        topNColorsByStackPosition: config.topNColorsByStackPosition || [],
      };
      const matchingIndices = findIndicesByColors(filters.selectedColors, this.allSliceNames, colorConfig);
      // No match means different data domains — preserve current selection
      if (matchingIndices.length === 0) return;
      this.currentlySelectedIndices = matchingIndices;
      this.dimNonSelectedSlices(matchingIndices);
    } else if (isNameBasedFilter || filters.selectedLegends?.length > 0) {
      const matchingIndices = findIndicesByNames(this.allSliceNames, filters.selectedLegends);
      // No match means different data domains — preserve current selection
      if (matchingIndices.length === 0) return;
      this.currentlySelectedIndices = matchingIndices;
      this.dimNonSelectedSlices(matchingIndices);
    } else if (filters.selectedIndices?.length > 0) {
      this.currentlySelectedIndices = filters.selectedIndices;
      this.dimNonSelectedSlices(filters.selectedIndices);
    }
  }

  protected dimNonSelectedSlices(selectedIndices: number[]): void {
    if (!this.originalSeriesData.length) return;
    if (selectedIndices.length === 0) {
      this.resetHighlight();
      return;
    }

    const updated = this.originalSeriesData.map((item: any, idx: number) => ({
      ...item,
      itemStyle: { ...item.itemStyle, opacity: selectedIndices.includes(idx) ? 1 : 0.3 },
    }));
    this.myChart.setOption({ series: [{ data: updated }] });
  }

  protected highlightSegment(name: string): void {
    if (!this.originalSeriesData.length) return;
    const updated = this.originalSeriesData.map((item: any) => ({
      ...item,
      itemStyle: { ...item.itemStyle, opacity: item.name === name ? 1 : 0.3 },
    }));
    this.myChart.setOption({ series: [{ data: updated }] });
  }

  protected resetHighlight(): void {
    if (!this.originalSeriesData.length) return;
    const reset = this.originalSeriesData.map((item: any) => ({
      ...item,
      itemStyle: { ...item.itemStyle, opacity: 1 },
    }));
    this.myChart.setOption({ series: [{ data: reset }] });
  }

  // LEGEND PAGINATION

  scrollLegend(direction: 'left' | 'right'): void {
    const element = this.legendContainerRef?.nativeElement;
    if (!element) return;

    const scrollAmount = element.clientWidth * 0.8;

    element.scrollBy({
      left: direction === 'right' ? scrollAmount : -scrollAmount,
      behavior: 'smooth',
    });
  }

  updateArrowVisibility(): void {
    if (!this.legendContainerRef) return;

    const element = this.legendContainerRef.nativeElement;

    this.showLeftArrow = element.scrollLeft > 0;
    this.showRightArrow = element.scrollWidth - element.scrollLeft - element.clientWidth > 1;
  }
}