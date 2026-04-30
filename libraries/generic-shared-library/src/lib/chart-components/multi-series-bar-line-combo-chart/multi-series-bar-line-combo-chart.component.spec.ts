import { ComponentFixture, TestBed } from '@angular/core/testing';
import * as echarts from 'echarts';
import { NEVER } from 'rxjs';
import { MultiSeriesBarLineComboChartComponent } from './multi-series-bar-line-combo-chart.component';
import { ConfigService } from '../../shared-services/config.service';
import { ChartWrapperService } from '../../shared-services/chart-wrapper.service';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';

describe('MultiSeriesBarLineComboChartComponent', () => {
  let component: MultiSeriesBarLineComboChartComponent;
  let fixture: ComponentFixture<MultiSeriesBarLineComboChartComponent>;

  const chartMock = {
    showLoading: jasmine.createSpy('showLoading'),
    hideLoading: jasmine.createSpy('hideLoading'),
    clear: jasmine.createSpy('clear'),
    setOption: jasmine.createSpy('setOption'),
    resize: jasmine.createSpy('resize'),
    dispose: jasmine.createSpy('dispose'),
    on: jasmine.createSpy('on'),
    off: jasmine.createSpy('off'),
    getOption: jasmine.createSpy('getOption').and.returnValue({ series: [] }),
  };

  const wrapperInstanceMock = {
    attach: jasmine.createSpy('attach'),
    afterRender: jasmine.createSpy('afterRender'),
    detach: jasmine.createSpy('detach'),
    setSourceData: jasmine.createSpy('setSourceData'),
    applyColorConsistency: jasmine.createSpy('applyColorConsistency').and.callFake((_name: string, color: string) => color),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MultiSeriesBarLineComboChartComponent],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            getConfig: jasmine.createSpy('getConfig'),
          },
        },
        {
          provide: ChartWrapperService,
          useValue: {
            createInstance: () => wrapperInstanceMock,
          },
        },
        {
          provide: ResponsiveLayoutService,
          useValue: {
            reflow$: NEVER,
            getFontScale: () => 1,
          },
        },
      ],
    }).compileComponents();

    spyOn(document, 'getElementById').and.returnValue(document.createElement('div'));
    spyOn(echarts, 'init').and.returnValue(chartMock as any);

    fixture = TestBed.createComponent(MultiSeriesBarLineComboChartComponent);
    component = fixture.componentInstance;
    component.data = {
      widgetId: 'combo-widget',
      title: 'Grouped Bar and Multi-Line Trend Chart',
      data: [
        {
          quarter: 'Q1',
          year: 2025,
          current_price: 132000,
          proposed_price: 138500,
          current_margin: 18.4,
          proposed_margin: 21.2,
        },
        {
          quarter: 'Q2',
          year: 2025,
          current_price: 136400,
          proposed_price: 143200,
          current_margin: 18.9,
          proposed_margin: 22.1,
        },
      ],
      chartConfig: {
        enableQuarterYearAxis: true,
        categoryFields: ['quarter', 'year'],
        barScale: 1000,
        barSuffix: 'K',
        lineSuffix: '%',
        lineDecimals: 1,
        series: [
          {
            mode: 'bar',
            name: 'Current Price',
            valueField: 'current_price',
            yAxisIndex: 0,
            valueScale: 1000,
            valueSuffix: 'K',
          },
          {
            mode: 'line',
            name: 'Current Margin',
            valueField: 'current_margin',
            yAxisIndex: 1,
            valueSuffix: '%',
            valueDecimals: 1,
          },
        ],
        annotations: {
          regions: [{ startCategory: 'Q1 2025', endCategory: 'Q2 2025', name: 'Window' }],
          lines: [{ axis: 'y', value: 20, name: 'Target' }],
          points: [{ category: 'Q2 2025', value: 22.1, name: 'Peak' }],
        },
      },
    };

    fixture.detectChanges();
  });

  it('should create and render grouped bars with labeled line points', () => {
    expect(component).toBeTruthy();
    expect(echarts.init).toHaveBeenCalled();
    expect(chartMock.setOption).toHaveBeenCalled();

    const option = chartMock.setOption.calls.mostRecent().args[0] as any;
    expect(option.series.length).toBe(2);
    expect(option.series[0].type).toBe('bar');
    expect(option.series[1].type).toBe('line');
    expect(option.series[1].label.show).toBeTrue();
    expect(option.series[1].labelLayout.hideOverlap).toBeTrue();
    expect(option.series[1].data[0].rawValue).toBe(18.4);
    expect(option.tooltip.trigger).toBe('axis');
    expect(option.legend.data).toEqual(['Current Price', 'Current Margin']);
    expect(option.series[0].markArea.data.length).toBe(1);
    expect(option.series[1].markLine.data.length).toBe(1);
    expect(option.series[1].markPoint.data.length).toBe(1);
    expect(wrapperInstanceMock.afterRender).toHaveBeenCalled();
  });
});
