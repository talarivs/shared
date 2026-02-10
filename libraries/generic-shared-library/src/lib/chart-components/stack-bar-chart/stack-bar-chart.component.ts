import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-stack-bar-chart',
  imports: [CommonModule],
  templateUrl: './stack-bar-chart.component.html',
  styleUrl: './stack-bar-chart.component.scss',
})
export class StackBarChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any; // widget config containing widgetId, apiUrl, title, etc.
  protected myChart!: echarts.ECharts;

  constructor(
    protected configService: ConfigService,
    protected globalFilterService: GlobalFilterService,
  ) {
    this.globalFilterService.filter$.subscribe((filters) => {
      if (Object.keys(filters).length !== 0) {
        this.loadAndRenderChart(filters);
      }
    });
  }

  ngAfterViewInit(): void {
    // Wait for the div to render
    setTimeout(() => this.loadAndRenderChart(), 0);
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
      this.configService.getConfig(this.data.apiUrl, filters).subscribe({
        next: (res) => this.initChart(res?.data),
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

    // Check for old format (category + series)
    if (chartData.category && chartData.series) {
      categories = chartData.category;
      seriesData = chartData.series.map((s: any) => ({
        name: s.name,
        type: 'bar',
        stack: 'total',
        emphasis: { focus: 'series' },
        data: s.data,
      }));
    }
    // Handle new Dictionary Format
    else {
      const seriesNames = Object.keys(chartData);
      if (seriesNames.length > 0) {
        // 1. Extract Categories from the first series
        // Assumes all series have aligned data points (same quarters/years)
        const firstSeriesData = chartData[seriesNames[0]];
        if (Array.isArray(firstSeriesData)) {
          categories = firstSeriesData.map((item: any) => `${item.quarter} ${item.year}`);
        }

        // 2. Build Series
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

    const option = {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: {
        data: seriesData.map((s) => s.name),
        bottom: 0,
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '10%', // logic for legend space
        containLabel: true,
      },
      xAxis: { type: 'category', data: categories },
      yAxis: { type: 'value' },
      series: seriesData,
    };

    if (this.myChart) {
      this.myChart.setOption(option);
      this.myChart.hideLoading();
    }
  }

  protected addResizeListener(): void {
    window.addEventListener('resize', this.handleResize);
  }

  protected handleResize = (): void => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.handleResize);
    this.myChart?.dispose();
  }
}
