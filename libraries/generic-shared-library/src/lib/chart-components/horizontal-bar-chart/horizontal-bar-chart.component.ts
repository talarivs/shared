import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, inject, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ChartFilterHandlerService } from '../../shared-services/chart-filter-handler.service';
import { formatStat, commaSeparatedValue, formatDecimalWithCommas } from '../../utils/format.utils';
import { buildConfigurableTooltipFormatter } from '../../utils/chart.utils';
import { DataErrorComponent } from '../../global-components/data-error/data-error.component';
import { debounceTime, Subject, Subscription, switchMap, takeUntil, of } from 'rxjs';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';

@Component({
  selector: 'app-horizontal-bar-chart',

  standalone: true,

  imports: [CommonModule, DataErrorComponent],

  templateUrl: './horizontal-bar-chart.component.html',

  styleUrl: './horizontal-bar-chart.component.scss',
})
export class HorizontalBarChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;

  protected responsiveLayoutService = inject(ResponsiveLayoutService);
  protected reflowSub?: Subscription;
  protected myChart!: echarts.ECharts;

  protected currentFilters: any = {};

  protected selectedCategory: string | null = null;

  public hasError = false;

  public errorMessage = '';

  protected unSubscribe$: Subject<void> = new Subject();

  constructor(
    protected configService: ConfigService,

    protected globalFilterService: GlobalFilterService,

    protected chartFilterHandler: ChartFilterHandlerService,
  ) {}

  ngAfterViewInit(): void {
    // Initial load without filters
    this.loadAndRenderChart()?.subscribe({
      next: (res: any) => {
        if (!res) return;
        const chartData = res?.data;
        if (chartData) {
          this.hasError = false;
          this.renderChart(chartData);
          this.addResizeListener();
        }
        this.myChart?.hideLoading();
      },
      error: () => {
        this.hasError = true;
        this.errorMessage = 'No Data available for the chart.';
        this.myChart?.hideLoading();
      },
    });

    this.globalFilterService.filter$
      .pipe(
        takeUntil(this.unSubscribe$),
        switchMap((filters) => {
          if (!this.chartFilterHandler.shouldReload(filters, this.data?.widgetId)) {
            return of(null);
          }

          const filterKey = this.data?.filterKey || 'category';

          const selected = filters?.requestParams?.[filterKey]?.[0] || null;

          // Clear selection state on reset (empty requestParams means reset)
          this.selectedCategory = selected;

          return this.loadAndRenderChart(filters) || of(null);
        }),
      )

      .subscribe({
        next: (res: any) => {
          if (!res) return;
          const chartData = res?.data;

          const isEmpty = !chartData || (Array.isArray(chartData) && chartData.length === 0);

          if (isEmpty) {
            this.hasError = true;

            this.errorMessage = 'No data available for the selected filters.';

            this.myChart.clear();
          } else {
            this.hasError = false;

            this.renderChart(chartData);

            this.addResizeListener();
          }

          this.myChart.hideLoading();
        },

        error: (err) => {
          this.hasError = true;

          this.errorMessage = 'No Data available for the chart.';

          this.myChart.clear();

          this.myChart.hideLoading();
        },
      });

    this.reflowSub = this.responsiveLayoutService.reflow$.subscribe(() => {
      this.myChart?.resize();
    });
  }

  protected loadAndRenderChart(filters?: any): any {
    this.currentFilters = filters;

    const chartDom = document.getElementById(this.data?.widgetId);

    if (!chartDom) return;

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }

    this.myChart.showLoading();

    return this.configService
      .getConfig(this.data.apiUrl, this.data, {
        ...filters,
        useQueryParams: this.data?.useQueryParams || false,
      })
      .pipe(takeUntil(this.unSubscribe$));
  }

  protected renderChart(chartData?: { category: string[]; value: number[] }): void {
    if (!this.data) return;

    const extendLeft = this.data.orientation === 'left';

    const option = {
      tooltip: {
        trigger: 'axis',
        appendToBody: true,
        axisPointer: { type: 'shadow' },

        formatter: (() => {
          const tooltipCfg = this.data?.chartConfig?.tooltip;
          const configurableFormatter = buildConfigurableTooltipFormatter(tooltipCfg);
          if (configurableFormatter) return configurableFormatter;

          return (params: any) => {
            const data = params[0];
            const category = data?.name || '';
            const value = data?.value || 0;
            const tooltipLabels = this.data?.tooltipLabels || {};
            const categoryLabel = tooltipLabels.category || 'Category';
            const valueLabel = tooltipLabels.value || 'Value';
            const formattedValue = this.data?.useCommaStat ? formatDecimalWithCommas(value) : value;
            return `${categoryLabel}: ${category}<br/>${valueLabel}: ${formattedValue}`;
          };
        })(),
      },

      grid: {
        left: 40,

        right: '40px',

        top: 5,

        bottom: 10,

        containLabel: true,
      },

      xAxis: {
        type: 'value',

        inverse: extendLeft,

        axisLabel: {
          show: false,
        },

        splitLine: {
          show: false,
        },
      },

      yAxis: {
        type: 'category',

        name: 'Engine Model',

        nameLocation: 'middle',

        nameGap: 50,

        nameTextStyle: {
          fontWeight: 'bold',

          fontSize: 14,
        },

        data: chartData?.category || [],

        axisLabel: {
          formatter: (value: string) => (value.length > 10 ? value.slice(0, 10) + '…' : value),
        },
      },

      series: [
        {
          type: 'bar',

          data:
            chartData?.category.map((cat, index) => {
              const value = chartData?.value[index];

              const isSelected = this.selectedCategory === null || this.selectedCategory === cat;

              const maxVal = Math.max(...(chartData?.value || []));

              return {
                value,

                itemStyle: {
                  color: isSelected ? this.data.barColor || '#91CC75' : 'rgba(200, 200, 200, 0.3)',
                },

                label: {
                  show: true,

                  offset: [2, 6],

                  position: (params: any) => {
                    const val = params.value;

                    return val < 0 ? 'insideLeft' : 'insideRight';
                  },

                  color: 'black',

                  formatter: ({ value }: any) => formatStat(value),
                },
              };
            }) || [],

          emphasis: {
            label: {
              show: true,
            },
          },
        },
      ],
    };

    this.myChart.setOption(option);

    setTimeout(() => this.myChart.hideLoading(), 1000);

    if (this.data?.filterKey) {
      this.setupChartClickEvent();
    }
  }

  protected setupChartClickEvent(): void {
    this.myChart.off('click');

    this.myChart.on('click', (params: any) => {
      const clickedCategory = params?.name;
      const filterKey = this.data?.filterKey || 'category';
      const widgetId = this.data?.widgetId;

      if (!clickedCategory) return;

      this.chartFilterHandler.updateFilterSelection(this.data, clickedCategory);
    });
  }

  protected addResizeListener(): void {
    window.addEventListener('resize', this.handleResize);
  }

  protected handleResize = (): void => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    this.reflowSub?.unsubscribe();
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
    window.removeEventListener('resize', this.handleResize);
    this.myChart?.dispose();
  }
}
