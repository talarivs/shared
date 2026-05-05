import { ComponentFixture, TestBed } from '@angular/core/testing';
import * as echarts from 'echarts';
import { BehaviorSubject, NEVER } from 'rxjs';
import { MultiSeriesBarLineComboChartComponent } from './multi-series-bar-line-combo-chart.component';
import { ConfigService } from '../../shared-services/config.service';
import { ChartWrapperService } from '../../shared-services/chart-wrapper.service';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';
import { ThemeService } from '../../shared-services/theme.service';

describe('MultiSeriesBarLineComboChartComponent', () => {
  let component: MultiSeriesBarLineComboChartComponent;
  let fixture: ComponentFixture<MultiSeriesBarLineComboChartComponent>;
  let themeSubject: BehaviorSubject<any>;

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

  const baseTheme = {
    name: 'dark',
    layout: {
      sidebar: { bg: '#043D63', text: '#ffffff', hoverBg: '#0b3554', activeBg: '#12476f', borderColor: 'transparent' },
      toolbar: { bg: '#043D63', text: '#ffffff', shadow: '0 4px 6px rgba(0,0,0,0.45)' },
      content: { bg: '#0b1220', text: '#e5e7eb', headingText: '#f9fafb' },
    },
    card: {
      bg: '#1f2937',
      headerBg: '#111827',
      headerText: '#f9fafb',
      bodyBg: '#1f2937',
      borderColor: '#374151',
      shadow: '0 2px 6px rgba(0,0,0,0.45)',
      hoverShadow: '0 6px 16px rgba(0,0,0,0.55)',
    },
    chart: {
      palette: ['#60a5fa', '#34d399', '#fbbf24'],
      bg: 'transparent',
      textColor: '#e5e7eb',
      axisLineColor: '#6b7280',
      axisLabelColor: '#d1d5db',
      splitLineColor: '#374151',
      legendTextColor: '#e5e7eb',
      emphasisShadowColor: 'rgba(0,0,0,0.85)',
      dataLabelInside: '#ffffff',
      dataLabelOutside: '#e5e7eb',
    },
    tooltip: {
      bg: '#111827',
      borderColor: '#374151',
      textColor: '#f9fafb',
      fontSize: 13,
    },
    table: {
      headerBg: '#0f172a',
      headerText: '#f9fafb',
      rowBg: '#1f2937',
      altRowBg: '#111827',
      hoverBg: '#273449',
      borderColor: '#374151',
      commonBg: '#1f3a5f',
      nonCommonBg: '#0b1220',
      frozenBg: '#1f2937',
      frozenBorderColor: '#4b5563',
    },
    filter: { bg: '#1f2937', borderColor: '#4b5563', text: '#e5e7eb', iconColor: '#9ca3af' },
    statCard: {
      bg: '#1f2937',
      titleColor: '#d1d5db',
      valueColor: '#ffffff',
      borderColor: '#4b5563',
      shadow: '0 2px 6px rgba(0,0,0,0.45)',
    },
    legend: {
      textColor: '#e5e7eb',
      borderColor: '#4b5563',
      hoverBg: '#374151',
      activeBg: 'rgba(96,165,250,0.25)',
      arrowColor: '#d1d5db',
    },
    dialog: {
      bg: '#1f2937',
      headerBg: '#111827',
      headerText: '#f9fafb',
      bodyText: '#e5e7eb',
      borderColor: '#374151',
      confirmBtnBg: '#2563eb',
      confirmBtnText: '#ffffff',
      cancelBtnBg: 'transparent',
      cancelBtnText: '#d1d5db',
    },
    form: {
      bg: '#1f2937',
      labelColor: '#e5e7eb',
      inputBg: '#111827',
      inputBorder: '#4b5563',
      inputText: '#f9fafb',
      focusBorder: '#60a5fa',
      errorColor: '#f87171',
      placeholderColor: '#9ca3af',
    },
    button: {
      primaryBg: '#b4061b',
      primaryText: '#ffffff',
      primaryHoverBg: '#dc2626',
      secondaryBg: '#374151',
      secondaryText: '#f9fafb',
      disabledBg: '#4b5563',
    },
    scrollbar: {
      trackBg: '#111827',
      thumbBg: '#4b5563',
      borderColor: '#374151',
    },
  };

  beforeEach(async () => {
    themeSubject = new BehaviorSubject<any>(baseTheme);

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
        {
          provide: ThemeService,
          useValue: {
            theme$: themeSubject.asObservable(),
            resolve: jasmine.createSpy('resolve').and.callFake(() => themeSubject.value),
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
    expect(echarts.init).toHaveBeenCalledWith(jasmine.any(HTMLDivElement), 'dvm');
    expect(chartMock.setOption).toHaveBeenCalled();

    const option = chartMock.setOption.calls.mostRecent().args[0] as any;
    expect(option.color).toEqual(baseTheme.chart.palette);
    expect(option.series.length).toBe(2);
    expect(option.series[0].type).toBe('bar');
    expect(option.series[1].type).toBe('line');
    expect(option.series[1].label.show).toBeTrue();
    expect(option.series[1].labelLayout.hideOverlap).toBeTrue();
    expect(option.series[1].data[0].rawValue).toBe(18.4);
    expect(option.tooltip.trigger).toBe('axis');
    expect(option.tooltip.backgroundColor).toBe(baseTheme.tooltip.bg);
    expect(option.tooltip.textStyle.color).toBe(baseTheme.tooltip.textColor);
    expect(option.legend.textStyle.color).toBe(baseTheme.chart.legendTextColor);
    expect(option.legend.data).toEqual(['Current Price', 'Current Margin']);
    expect(option.series[0].markArea.data.length).toBe(1);
    expect(option.series[1].markLine.data.length).toBe(1);
    expect(option.series[1].markPoint.data.length).toBe(1);
    expect(wrapperInstanceMock.afterRender).toHaveBeenCalled();
  });

  it('re-renders with fresh theme tokens when the active theme changes', () => {
    chartMock.dispose.calls.reset();

    themeSubject.next({
      ...baseTheme,
      tooltip: {
        ...baseTheme.tooltip,
        bg: '#020617',
      },
      chart: {
        ...baseTheme.chart,
        legendTextColor: '#cbd5e1',
      },
    });

    expect(chartMock.dispose).toHaveBeenCalled();

    const option = chartMock.setOption.calls.mostRecent().args[0] as any;
    expect(option.tooltip.backgroundColor).toBe('#020617');
    expect(option.legend.textStyle.color).toBe('#cbd5e1');
  });

  it('replaces legacy light-mode text colors from chart config with active theme colors', () => {
    component.data = {
      ...component.data,
      chartConfig: {
        ...component.data.chartConfig,
        legendTextColor: '#334155',
        yearAxisLabelColor: '#334155',
        tooltip: {
          ...component.data.chartConfig.tooltip,
          textColor: '#0f172a',
          backgroundColor: 'rgba(255, 255, 255, 0.97)',
          borderColor: '#e2e8f0',
        },
        yAxes: [
          {
            ...component.data.chartConfig.yAxes[0],
            labelColor: '#475569',
          },
          {
            ...component.data.chartConfig.yAxes[1],
            labelColor: '#475569',
          },
        ],
      },
    };

    (component as any).renderChart(component.data.data);

    const option = chartMock.setOption.calls.mostRecent().args[0] as any;
    expect(option.legend.textStyle.color).toBe(baseTheme.chart.legendTextColor);
    expect(option.tooltip.textStyle.color).toBe(baseTheme.tooltip.textColor);
    expect(option.tooltip.backgroundColor).toBe(baseTheme.tooltip.bg);
    expect(option.yAxis[0].axisLabel.color).toBe(baseTheme.chart.axisLabelColor);
    expect(option.xAxis[1].axisLabel.color).toBe(baseTheme.chart.textColor);
  });
});
