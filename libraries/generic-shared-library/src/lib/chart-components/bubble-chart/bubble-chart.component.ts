import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-bubble-chart',
  standalone: true,
  imports: [],
  templateUrl: './bubble-chart.component.html',
  styleUrl: './bubble-chart.component.scss',
})
export class BubbleChartComponent implements AfterViewInit, OnDestroy {
  @Input() data!: any;
  protected myChart!: echarts.ECharts;

  constructor(
    protected configService: ConfigService,
    protected globalFilterService: GlobalFilterService,
  ) {
    this.globalFilterService.filter$.subscribe((filters: any) => {
      if (filters && Object.keys(filters).length !== 0) {
        // Legend sync payloads are not request filters.
        if (filters?.legendSync) return;
        this.loadAndRenderChart(filters);
      }
    });
  }

  ngAfterViewInit(): void {
    // We use a small delay to ensure the [id] binding is finished
    setTimeout(() => {
      this.loadAndRenderChart();
    }, 100);
  }

  protected loadAndRenderChart(filters?: any): void {
    const chartDom = document.getElementById(this.data.widgetId);
    
    if (!chartDom) {
      console.error('ECharts: Element not found with ID', this.data.widgetId);
      return;
    }

    if (!this.myChart) {
      this.myChart = echarts.init(chartDom);
    }

    this.myChart.showLoading();

    // Build Payload
    const sourceParams = filters?.requestParams || filters || {};
    const whereConditions: any[] = [];
    Object.keys(sourceParams).forEach((key) => {
      const vals = Array.isArray(sourceParams[key]) ? sourceParams[key] : [sourceParams[key]];
      if (vals.length > 0 && vals[0] !== '') {
        whereConditions.push({
          attributeName: key, operator: vals.length > 1 ? 'IN' : '=', attributeValues: vals, logicalOperator: 'AND'
        });
      }
    });
    if (whereConditions.length > 0) whereConditions[whereConditions.length - 1].logicalOperator = '';

    this.data = { ...this.data, customPayload: { filter: { where: whereConditions, join: {}, orderBy: {} } } };

    this.configService.getConfig(this.data.apiUrl, this.data, filters, 'post').subscribe({
      next: (res: any) => {
        const rawData = res?.data || [];
        if (Array.isArray(rawData) && rawData.length > 0) {
          // Format: [X (Margin), Y (%), Size (Sales), Label (Region)]
          const points = rawData.map((item: any) => [
            Number(item.margin) / 1000000,
            Number(item.percentage),
            Number(item.nrp_sales) / 1000000,
            item.region
          ]);
          this.renderChart(points);
        } else {
          this.myChart?.hideLoading();
        }
      },
      error: () => this.myChart?.hideLoading()
    });
  }

  protected renderChart(points: any[]): void {
    const option = {
      grid: { top: '10%', left: '10%', right: '10%', bottom: '15%' },
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          return `<b>${params.data[3]}</b><br/>Margin: $${params.data[0].toFixed(2)}M<br/>Sales: $${params.data[2].toFixed(2)}M`;
        }
      },
      xAxis: { name: 'Margin (M)', scale: true, splitLine: { show: false } },
      yAxis: { name: 'Margin %', scale: true, splitLine: { show: false } },
      series: [{
        type: 'scatter',
        data: points,
        // symbolSize: ensure a minimum size of 15 so they are visible
        symbolSize: (data: any) => Math.max(15, Math.sqrt(data[2]) * 12),
        itemStyle: {
          color: '#DA291C',
          opacity: 0.7,
          borderColor: '#fff',
          borderWidth: 1
        },
        label: {
          show: true,
          formatter: (p: any) => p.data[3],
          position: 'right'
        },
        markLine: {
          silent: true,
          symbol: 'none',
          label: { show: true, formatter: '65%', color: '#6b7280' },
          lineStyle: { type: 'dashed', color: '#6b7280', width: 1 },
          data: [{ yAxis: 65 }],
        },
      }]
    };

    this.myChart.setOption(option, true);
    this.myChart.hideLoading();
    
    // Crucial: Call resize once after data is set
    setTimeout(() => this.myChart.resize(), 50);
  }

  ngOnDestroy(): void {
    if (this.myChart) this.myChart.dispose();
  }
}
