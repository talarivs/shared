import { AfterViewInit, Component, inject, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { Subject, Subscription, of } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ChartFilterHandlerService } from '../../shared-services/chart-filter-handler.service';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';
import { formatTooltipValue, getTooltipLabel, buildConfigurableAxisLabel } from '../../utils/chart.utils';
@Component({
  selector: 'app-bubble-chart',
  imports: [],
  standalone: true,
  templateUrl: './bubble-chart.component.html',
  styleUrl: './bubble-chart.component.scss',
})
export class BubbleChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  protected myChart!: echarts.ECharts;
  protected responsiveLayoutService = inject(ResponsiveLayoutService);
  protected reflowSub?: Subscription;

  protected unSubscribe$: Subject<void> = new Subject();
  protected filterSub?: Subscription;

  constructor(
    protected configService: ConfigService,
    protected globalFilterService: GlobalFilterService,
    protected chartFilterHandler: ChartFilterHandlerService,
  ) {}

  ngAfterViewInit(): void {
    this.loadAndRenderChart()?.subscribe({
      next: (res: any) => {
        if (!res) return;
        this.renderChart(res?.data);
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
          return this.loadAndRenderChart(filters) || of(null);
        }),
      )
      .subscribe({
        next: (res: any) => {
          if (!res) return;
          this.renderChart(res?.data);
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
      requestAnimationFrame(() => this.myChart?.resize());
    }

    this.myChart.showLoading();

    return this.configService.getConfig(this.data.apiUrl, this.data, filters);
  }

  protected renderChart(chartData?: { points: any[] }): void {
    const option = {
      tooltip: {
        trigger: 'item',
        appendToBody: true,
        formatter: (() => {
          const tooltipCfg = this.data?.chartConfig?.tooltip;
          if (tooltipCfg?.fields?.length) {
            return (params: any) => {
              const d = params.data;
              const lines: string[] = [];
              for (const field of tooltipCfg.fields) {
                const label = getTooltipLabel(field, tooltipCfg.autoCapitalizeKeys !== false);
                const idx = parseInt(field.key, 10);
                const rawValue = !isNaN(idx) ? d[idx] : d[field.key];
                lines.push(`<b>${label}:</b> ${formatTooltipValue(rawValue, field)}`);
              }
              return lines.join('<br/>');
            };
          }
          return (params: any) => {
            const [gdp, lifeExp, pop, country] = params.data;
            return `
            <strong>${country}</strong><br/>
            GDP: ${gdp}<br/>
            Life Expectancy: ${lifeExp}<br/>
            Population: ${pop}
          `;
          };
        })(),
      },
      grid: {
        top: '10%',
        left: '2%',
        right: '4%',
        bottom: '15%',
        containLabel: true,
      },
      xAxis: {
        scale: true,
        min: 0,
      },
      yAxis: {
        scale: true,
        min: 60,
        ...( buildConfigurableAxisLabel(this.data?.chartConfig?.yAxis)
          ? { axisLabel: buildConfigurableAxisLabel(this.data?.chartConfig?.yAxis) }
          : {}),
      },
      series: [
        {
          type: 'scatter',
          data: chartData?.points,
          symbolSize: function (data: any[]) {
            return Math.sqrt(data[2]) / 100;
          },
          emphasis: {
            focus: 'series',
            label: {
              show: true,
              formatter: (param: any) => param.data[3],
              position: 'top',
            },
          },
          itemStyle: { color: '#5470C6' },
        },
      ],
    };

    this.myChart.setOption(option);
    requestAnimationFrame(() => {
      this.myChart?.resize();
      this.myChart?.hideLoading();
    });

    this.setupChartClickEvent();
  }

  protected setupChartClickEvent(): void {
    this.myChart.off('click');
    this.myChart.on('click', (params: any) => {
      this.chartFilterHandler.updateFilterSelection(this.data, params.name);
    });
  }

  protected addResizeListener(): void {
    window.addEventListener('resize', this.resizeChart);
  }
  protected resizeChart = () => {
    this.myChart?.resize();
  };

  ngOnDestroy(): void {
    this.reflowSub?.unsubscribe();
    this.filterSub?.unsubscribe();
    this.unSubscribe$.next();
    this.unSubscribe$.complete();
    window.removeEventListener('resize', this.resizeChart);
    this.myChart?.dispose();
  }
}
