import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { GlobalFilterService } from '../../../lib/shared-services/global-filter-service'; // Adjust path accordingly
import * as echarts from 'echarts';
import { Subscription } from 'rxjs';

@Component({
  selector: 'mbar-mline',
  imports: [],
  templateUrl: './mbar-mline.html',
  styleUrl: './mbar-mline.css'
})







export class MbarMline implements OnInit, OnDestroy {
  @Input() data: any; // Input property to accept the JSON configuration
  private filterSub!: Subscription; // Subscription for filter changes
  chartInstance: any;
  dummyData: any;
  bars: string[] = [];
  lines: string[] = [];

  constructor(
    private http: HttpClient,
    private globalFilterService: GlobalFilterService
  ) { }

  ngOnInit(): void {
    if (this.data) {
      this.bars = this.data.bars || [];
      this.lines = this.data.lines || [];
      this.loadFilters();
      this.loadData();
    }

    // Subscribe to global filter updates
    this.filterSub = this.globalFilterService.filter$.subscribe((filterData) => {
      // Check if the filter key matches the selected filter and update accordingly
      if (this.data.filterKey) {
        const selectedFilterValue = filterData.requestParams[this.data.filterKey[0]];
        if (selectedFilterValue) {
          this.applyFilter(selectedFilterValue);
        }
      }
    });
  }

  ngOnDestroy(): void {
    if (this.filterSub) {
      this.filterSub.unsubscribe();
    }
  }

  loadFilters() {
    this.globalFilterService.filter$.subscribe((filterData) => {
      console.log('Updated Filters:', filterData);
      // You can now update chart based on new filters if required
    });
  }

  loadData() {
    const dummyDataUrl = this.data.apiUrl;
    if (dummyDataUrl) {
      this.loadDummyData(dummyDataUrl);
    } else {
      console.error('No data URL provided!');
    }
  }

  // Load the dummy data from a JSON file or API
  loadDummyData(url: string) {
    this.http.get(url).subscribe((data: any) => {
      this.dummyData = data;
      this.setupChart();
    });
  }

  setupChart(): void {
    const options = {
      color: this.data.colors || ['#5070dd', '#b6d634', '#505372'],
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' }
      },
      grid: { right: '20%' },
      toolbox: {
        feature: {
          dataView: { show: false, readOnly: false },
          restore: { show: false },
          saveAsImage: { show: false }
        }
      },
      legend: { data: [...this.bars, ...this.lines] },
      xAxis: [{
        type: 'category',
        axisTick: { alignWithLabel: true },
        data: this.dummyData.category
      }],
      yAxis: [
        ...this.bars.map((bar, index) => ({
          type: 'value',
          name: bar,
          position: index % 2 === 0 ? 'right' : 'left',
          axisLine: { show: true, lineStyle: { color: this.data.colors[index] } },
          axisLabel: { formatter: '{value} ml' }
        })),
        ...this.lines.map((line, index) => ({
          type: 'value',
          name: line,
          position: index % 2 === 0 ? 'left' : 'right',
          axisLine: { show: true, lineStyle: { color: this.data.colors[index + this.bars.length] } },
          axisLabel: { formatter: '{value} °C' }
        }))
      ],
      series: [
        ...this.bars.map((bar, index) => ({
          name: bar,
          type: 'bar',
          data: this.dummyData[bar]
        })),
        ...this.lines.map((line, index) => ({
          name: line,
          type: 'line',
          yAxisIndex: index + this.bars.length,
          data: this.dummyData[line]
        }))
      ]
    };

    const chartElement = document.getElementById(this.data.widgetId);
    if (chartElement) {
      this.chartInstance = echarts.init(chartElement);
      this.chartInstance.setOption(options);

      // Set up click event after chart is initialized
      this.setupChartClickEvent();
    } else {
      console.error('Chart element not found!');
    }
  }

  // Apply filter to update the chart
  applyFilter(filterValue: any): void {
    console.log('Filter applied:', filterValue);
    this.setupChart(); // Re-render chart with the filtered data
  }

  private setupChartClickEvent(): void {
    // 1. Remove any previous click event listeners
    console.log('Step 1: Removing previous click event listeners');
    this.chartInstance.off('click');

    // 2. Add a new click event listener
    console.log('Step 2: Adding new click event listener');
    this.chartInstance.on('click', (params: any) => {
      // 3. Log the entire params object to inspect its structure
      console.log('Step 3: Chart Clicked Params:', params);

      const selectedCategory = params?.seriesName;
      // The name of the clicked category
      const selectedValue = params?.value;  // The value of the clicked bar or line
      // console.log('3.1 selected category',selectedCategory ,'selectedvalue' ,selectedValue);

      // 4. Check if no valid selection exists
      if (!selectedCategory || selectedValue === undefined) {
        console.error('Step 4: Invalid selection: No category or value found in clicked element.');
        return;
      }

      // 5. Log the selected category and value
      console.log(`Step 5: Selected Category: ${selectedCategory}, Value: ${selectedValue}`);

      // 6. Get the filterKey and filterListener from the JSON config
      console.log('Step 6: Retrieving filterKey and filterListener from config');
      const filterKey = this.data.filterKey; // Array of keys to be filtered
      const filterListener = this.data.filterListener; // Array of widgetIds to be updated

      // 7. Apply the selected filter to the current chart
      if (filterKey && filterKey.length > 0) {
        console.log('Step 7: Applying filter to globalFilterService');
        this.globalFilterService.updateFilterSelection(
          filterKey[0], [selectedCategory], false, this.data.widgetId, true
        );

        // 8. If filterListener is specified, propagate the filter change to other widgets
        if (filterListener && filterListener.length > 0) {
          console.log('Step 8: Applying filter to other widgets:', filterListener);
          filterListener.forEach((listenerWidgetId: string) => {
            this.globalFilterService.updateFilterSelection(
              filterKey[0], [selectedCategory], false, listenerWidgetId, true
            );
          });
        }
      } else {
        console.error('Step 9: No valid filterKey found for filtering');
      }
    });
  }

}

