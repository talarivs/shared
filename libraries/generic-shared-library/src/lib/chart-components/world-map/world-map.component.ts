
import {
  Component,
  AfterViewInit,
  OnDestroy,
  Input
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import * as echarts from 'echarts';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

@Component({
  selector: 'app-world-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './world-map.component.html',
  styleUrls: ['./world-map.component.scss']
})
export class WorldMapComponent implements AfterViewInit, OnDestroy {

  @Input() data: any;

  private chart!: echarts.ECharts;
  private mapRegistered = false;

  constructor(
    protected configService: ConfigService,
    protected globalFilterService: GlobalFilterService,
    private http: HttpClient
  ) {
    // Subscribe to filter changes
    this.globalFilterService.filter$.subscribe((filters) => {
      if (Object.keys(filters).length !== 0) {
        this.loadChart(filters);
      }
    });
  }

  ngAfterViewInit(): void {
    this.loadChart();
  }

  private loadChart(filters?: any): void {
    const chartDom = document.getElementById(this.data.widgetId);
    if (!chartDom) return;

    if (!this.chart) {
      this.chart = echarts.init(chartDom);
    }

    this.chart.showLoading();

    // Register the world map GeoJSON if not already done
    if (!this.mapRegistered) {
      this.http.get('assets/world.json').subscribe({
        next: (worldJson: any) => {
          echarts.registerMap('world', worldJson);
          this.mapRegistered = true;
          this.fetchData(filters);
        },
        error: () => {
          this.chart.hideLoading();
          console.error('Failed to load world map GeoJSON');
        }
      });
    } else {
      this.fetchData(filters);
    }
  }

  private fetchData(filters?: any): void {
    this.configService.getConfig(this.data.apiUrl, filters).subscribe({
      next: (res) => {
        this.renderChart(res?.data);
      },
      error: () => {
        this.chart.hideLoading();
      }
    });
  }

  private renderChart(chartData?: { regions: { name: string; value: number }[] }): void {
    if (!this.data) return;

    const regions = chartData?.regions || [];

    // Determine static mode: supports boolean true or string 'n' for backward compatibility
    const isStatic = this.data?.static === true || this.data?.static === 'n' || this.data?.isStatic === true;

    const option: any = {
      title: {
        left: 'center'
      },
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          return `<strong>${params.name}</strong><br/>Value: ${params.value ?? 'N/A'}`;
        }
      },
      visualMap: {
        show: false,
        min: 0,
        max: regions.length > 0 ? Math.max(...regions.map((r: any) => r.value)) : 1000,
        inRange: {
          color: ['#e0f3f8', '#abd9e9', '#74add1', '#4575b4', '#313695']
        }
      },
      series: [
        {
          name: this.data.title || 'World Map',
          type: 'map',
          map: 'world',
          // If static mode is enabled in widget JSON, disable roam (pan/zoom) and make chart silent
          roam: !isStatic,
          silent: isStatic,
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          emphasis: {
            label: {
              show: true
            },
            itemStyle: {
              areaColor: '#f4a582'
            }
          },
          data: regions
        }
      ]
    };

    this.chart.setOption(option);
    setTimeout(() => {
      this.chart.hideLoading();
    }, 500);

    window.addEventListener('resize', () => this.chart?.resize());
  }

  ngOnDestroy(): void {
    this.chart?.dispose();
  }
}