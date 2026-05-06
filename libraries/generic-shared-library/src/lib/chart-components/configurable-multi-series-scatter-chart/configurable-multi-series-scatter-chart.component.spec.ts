import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  ConfigurableMultiSeriesScatterChartComponent,
  formatPercentAxisValue,
  getUniqueCategories,
  getUniqueSeriesNames,
  normalizeMultiSeriesScatterData,
  resolveLegendSymbolClass,
  resolveScatterColor,
  resolveScatterSymbol,
  resolveScatterSymbolSize,
} from './configurable-multi-series-scatter-chart.component';

describe('ConfigurableMultiSeriesScatterChartComponent', () => {
  let component: ConfigurableMultiSeriesScatterChartComponent;
  let fixture: ComponentFixture<ConfigurableMultiSeriesScatterChartComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfigurableMultiSeriesScatterChartComponent],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfigurableMultiSeriesScatterChartComponent);
    component = fixture.componentInstance;
    component.data = {
      widgetId: 'test-scatter',
      apiUrl: 'assets/charts-config/configurable-multi-series-scatter-chart-config.json',
      chartConfig: {},
    };
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should normalize configured point fields', () => {
    const normalized = normalizeMultiSeriesScatterData(
      {
        categoryList: ['Q1', 'Q2'],
        rows: [
          { period: 'Q1', customerName: 'Customer A', oemName: 'OEM A', percent: -4.5 },
          { period: 'Q2', customerName: 'Customer B', oemName: 'OEM B', percent: 12 },
        ],
        bands: [{ name: 'OEM benchmark', from: -5, to: 5 }],
      },
      {
        categoriesKey: 'categoryList',
        pointsKey: 'rows',
        categoryKey: 'period',
        seriesKey: 'customerName',
        oemKey: 'oemName',
        valueKey: 'percent',
        benchmarkBandsKey: 'bands',
      },
    );

    expect(normalized.categories).toEqual(['Q1', 'Q2']);
    expect(normalized.points.length).toBe(2);
    expect(normalized.points[0].series).toBe('Customer A');
    expect(normalized.points[0].value).toBe(-4.5);
    expect(normalized.benchmarkBands[0].from).toBe(-5);
  });

  it('should derive dynamic categories and series names', () => {
    const normalized = normalizeMultiSeriesScatterData(
      {
        points: [
          { category: 'Q1', series: 'A', value: 1 },
          { category: 'Q2', series: 'A', value: 2 },
          { category: 'Q2', series: 'B', value: 3 },
        ],
      },
      {},
    );

    expect(getUniqueSeriesNames(normalized.points)).toEqual(['A', 'B']);
    expect(getUniqueCategories(normalized.points)).toEqual(['Q1', 'Q2']);
  });

  it('should resolve configured colors and symbols before palette fallback', () => {
    const config = {
      colorMap: { CustomerA: '#000000' },
      symbolMap: { CustomerA: 'diamond' },
      colors: ['#111111'],
      symbols: ['rect'],
    };

    expect(resolveScatterColor('CustomerA', 0, config)).toBe('#000000');
    expect(resolveScatterSymbol('CustomerA', 0, config)).toBe('diamond');
    expect(resolveScatterColor('CustomerB', 0, config)).toBe('#111111');
    expect(resolveScatterSymbol('CustomerB', 0, config)).toBe('rect');
  });

  it('should format positive and negative percentage axis values', () => {
    expect(formatPercentAxisValue(-12.4, '%', 1)).toBe('-12.4%');
    expect(formatPercentAxisValue(20, '%', 0)).toBe('20%');
  });

  it('should map custom path symbols to table classes', () => {
    expect(resolveLegendSymbolClass('circle', 0)).toBe('circle');
    expect(resolveLegendSymbolClass('path://M0,0L1,1', 0)).toBe('custom-a');
    expect(resolveLegendSymbolClass('path://M0,0L1,1', 1)).toBe('custom-b');
  });

  it('should scale pin symbols so their visible head matches the configured size', () => {
    expect(resolveScatterSymbolSize('circle', { symbolSize: 14 })).toBe(14);
    expect(resolveScatterSymbolSize('pin', { symbolSize: 14 })).toBe(23);
    expect(resolveScatterSymbolSize('pin', { symbolSize: 14, symbolSizeMap: { pin: 18 } })).toBe(18);
  });
});
