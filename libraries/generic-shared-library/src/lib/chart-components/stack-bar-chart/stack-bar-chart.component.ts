import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, inject, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ChartFilterHandlerService } from '../../shared-services/chart-filter-handler.service';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';
import { buildConfigurableTooltipFormatter, buildConfigurableAxisLabel } from '../../utils/chart.utils';

@Component({
  selector: 'app-stack-bar-chart',
  imports: [CommonModule],
  templateUrl: './stack-bar-chart.component.html',
  styleUrl: './stack-bar-chart.component.scss',
})
export class StackBarChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any; // widget config containing widgetId, apiUrl, title, etc.
  protected myChart!: echarts.ECharts;
  protected responsiveLayoutService = inject(ResponsiveLayoutService);
  protected reflowSub?: Subscription;

  constructor(
    protected configService: ConfigService,
    protected globalFilterService: GlobalFilterService,
    protected chartFilterHandler: ChartFilterHandlerService,
  ) {
    this.globalFilterService.filter$.subscribe((filters) => {
      // Check if this update is targeted
      if (this.chartFilterHandler.shouldReload(filters, this.data.widgetId)) {
        if (Object.keys(filters).length !== 0) {
          this.loadAndRenderChart(filters);
        }
      }
    });
  }

  ngAfterViewInit(): void {
    // Wait for the div to render
    setTimeout(() => this.loadAndRenderChart(), 0);
    this.reflowSub = this.responsiveLayoutService.reflow$.subscribe(() => {
      this.myChart?.resize();
    });
  }

  protected loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data?.widgetId || '');
    if (!chartDom) {
      console.warn('Chart DOM not found:', this.data?.widgetId);
      return;
    }

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }

    this.myChart.showLoading();

    if (this.data?.data) {
      // Static data provided in config
      this.initChart(this.data.data);
    } else if (this.data?.apiUrl) {
      // Fetch from API or local JSON
      this.configService.getConfig(this.data.apiUrl, this.data, filters).subscribe({
        next: (res) => this.initChart(res?.data || res),
        error: () => this.myChart.hideLoading(),
      });
    } else {
      this.myChart.hideLoading();
      console.warn('No data or apiUrl provided for widget:', this.data?.widgetId);
    }

    this.addResizeListener();
  }

  protected initChart(chartData: any): void {
    if (!chartData) {
      console.warn('No chart data found for widget:', this.data?.widgetId);
      return;
    }

    let categories: string[] = [];
    let seriesData: any[] = [];

    // 1. GENERIC FLAT ARRAY FORMAT (Configurable Keys)
    const dataKey = this.data?.dataKey; // e.g. "engineModels"
    const seriesKey = this.data?.seriesKey; // e.g. "engineModel"

    if (dataKey && chartData[dataKey] && Array.isArray(chartData[dataKey])) {
      const flatData = chartData[dataKey];

      // A. Extract Unique Categories (X-Axis) -> "Q4 2023"
      // We use a Set to ensure uniqueness and sort them naturally
      const uniqueCategories = Array.from(
        new Set(flatData.map((d: any) => `${d.quarter} ${d.year}`)),
      );
      categories = uniqueCategories;

      // B. Extract Unique Series Names -> "QSK 60", "CPG", etc.
      const uniqueSeriesNames = Array.from(
        new Set(flatData.map((d: any) => d[seriesKey] || 'Unknown')),
      );

      // C. Map Data to Series (handling potential missing points)
      seriesData = uniqueSeriesNames.map((name: any) => {
        const seriesPoints = categories.map((cat) => {
          // Find point matching this series AND this category
          const point = flatData.find(
            (d: any) => d[seriesKey] === name && `${d.quarter} ${d.year}` === cat,
          );
          // Return full object if found, ensuring 'value' property exists for ECharts
          return point ? { ...point, value: point.value } : 0;
        });

        return {
          name: name,
          type: 'bar',
          stack: 'total',
          emphasis: { focus: 'series' },
          data: seriesPoints,
        };
      });
    }

    // 2. BACKWARD COMPATIBILITY: Dictionary Format
    else if (!chartData.category && !chartData.series) {
      const seriesNames = Object.keys(chartData);
      if (seriesNames.length > 0) {
        const firstSeriesData = chartData[seriesNames[0]];
        if (Array.isArray(firstSeriesData)) {
          categories = firstSeriesData.map((item: any) => `${item.quarter} ${item.year}`);
        }
        seriesData = seriesNames.map((name) => {
          const rawData = chartData[name];
          return {
            name: name,
            type: 'bar',
            stack: 'total',
            emphasis: { focus: 'series' },
            data: Array.isArray(rawData) ? rawData.map((d: any) => d.value) : [],
          };
        });
      }
    }

    // 3. BACKWARD COMPATIBILITY: Standard Format (category + series)
    else if (chartData.category && chartData.series) {
      categories = chartData.category;
      seriesData = chartData.series.map((s: any) => ({
        name: s.name,
        type: 'bar',
        stack: 'total',
        emphasis: { focus: 'series' },
        data: s.data,
      }));
    }

    const tooltipCfg = this.data?.chartConfig?.tooltip;
    const formatter = buildConfigurableTooltipFormatter(tooltipCfg);

    const option = {
      tooltip: {
        trigger: tooltipCfg?.trigger || 'axis',
        appendToBody: true,
        axisPointer: { type: 'shadow' },
        ...(formatter ? { formatter } : {}),
      },
      legend: {
        data: seriesData.map((s) => s.name),
        bottom: 0,
        type: 'scroll', // In case of many engine models
      },
      grid: {
        top: '15%',
        left: '2%',
        right: '4%',
        bottom: '20%',
        containLabel: true,
      },
      xAxis: { type: 'category', data: categories },
      yAxis: {
        type: 'value',
        ...( buildConfigurableAxisLabel(this.data?.chartConfig?.yAxis)
          ? { axisLabel: buildConfigurableAxisLabel(this.data?.chartConfig?.yAxis) }
          : {}),
      },
      series: seriesData,
    };

    if (this.myChart) {
      this.myChart.setOption(option, true); // true = not merge, basically clear old
      this.myChart.hideLoading();
      this.setupChartClickEvent();
    }
  }

  protected setupChartClickEvent(): void {
    this.myChart.off('click');
    this.myChart.on('click', (params: any) => {
      this.updateFilterSelection(params);
    });
  }

  protected updateFilterSelection(params: any): void {
    // Pass params.data (full object) if available, otherwise fallback to name
    const dataToPass = params.data && typeof params.data === 'object' ? params.data : params.name;
    this.chartFilterHandler.updateFilterSelection(this.data, dataToPass);
  }

  protected addResizeListener(): void {
    window.addEventListener('resize', this.handleResize);
  }

  protected handleResize = (): void => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    this.reflowSub?.unsubscribe();
    window.removeEventListener('resize', this.handleResize);
    this.myChart?.dispose();
  }
}
