import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, of, Subject } from 'rxjs';
import { ConfigDrivenSuperTableComponent } from './config-driven-super-table.component';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ChartRendererService } from '../../shared-services/chart-renderer.service';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';
import { ThemeService } from '../../shared-services/theme.service';

describe('ConfigDrivenSuperTableComponent', () => {
  let component: ConfigDrivenSuperTableComponent;
  let fixture: ComponentFixture<ConfigDrivenSuperTableComponent>;
  let filterSubject: Subject<any>;
  let themeSubject: BehaviorSubject<any>;
  let configServiceSpy: jasmine.SpyObj<ConfigService>;
  let chartRendererSpy: jasmine.SpyObj<ChartRendererService>;
  let responsiveLayoutServiceMock: any;
  let globalFilterServiceMock: any;
  let themeServiceMock: any;

  beforeEach(async () => {
    filterSubject = new Subject<any>();
    themeSubject = new BehaviorSubject<any>({
      name: 'default',
      layout: {
        sidebar: { bg: '#000', text: '#fff', hoverBg: '#111', activeBg: '#222', borderColor: '#333' },
        toolbar: { bg: '#fff', text: '#111', shadow: 'none' },
        content: { bg: '#f8fafc', text: '#0f172a', headingText: '#020617' },
      },
      card: {
        bg: '#ffffff',
        headerBg: '#0f172a',
        headerText: '#ffffff',
        bodyBg: '#ffffff',
        borderColor: '#d7dee7',
        shadow: '0 12px 30px rgba(15, 23, 42, 0.08)',
        hoverShadow: '0 16px 40px rgba(15, 23, 42, 0.12)',
      },
      chart: {
        palette: ['#043D63'],
        bg: '#ffffff',
        textColor: '#0f172a',
        axisLineColor: '#cbd5e1',
        axisLabelColor: '#475569',
        splitLineColor: '#e2e8f0',
        legendTextColor: '#0f172a',
        emphasisShadowColor: 'rgba(15, 23, 42, 0.12)',
        dataLabelInside: '#ffffff',
        dataLabelOutside: '#0f172a',
      },
      tooltip: {
        bg: '#ffffff',
        borderColor: '#d7dee7',
        textColor: '#0f172a',
        fontSize: 12,
      },
      table: {
        headerBg: '#043D63',
        headerText: '#ffffff',
        rowBg: '#ffffff',
        altRowBg: '#f8fafc',
        hoverBg: '#f1f5f9',
        borderColor: '#d7dee7',
        commonBg: '#e8eef8',
        nonCommonBg: '#fbfdff',
        frozenBg: '#ffffff',
        frozenBorderColor: '#cbd5e1',
      },
      filter: { bg: '#ffffff', borderColor: '#cbd5e1', text: '#0f172a', iconColor: '#0369a1' },
      statCard: {
        bg: '#ffffff',
        titleColor: '#475569',
        valueColor: '#0f172a',
        borderColor: '#d7dee7',
        shadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
      },
      legend: {
        textColor: '#0f172a',
        borderColor: '#d7dee7',
        hoverBg: '#f8fafc',
        activeBg: '#e2e8f0',
        arrowColor: '#0f172a',
      },
      dialog: {
        bg: '#ffffff',
        headerBg: '#f1f5f9',
        headerText: '#0f172a',
        bodyText: '#1e293b',
        borderColor: '#d7dee7',
        confirmBtnBg: '#043D63',
        confirmBtnText: '#ffffff',
        cancelBtnBg: '#ffffff',
        cancelBtnText: '#0f172a',
      },
      form: {
        bg: '#ffffff',
        labelColor: '#334155',
        inputBg: '#ffffff',
        inputBorder: '#cbd5e1',
        inputText: '#0f172a',
        focusBorder: '#0e7490',
        errorColor: '#b91c1c',
        placeholderColor: '#94a3b8',
      },
      button: {
        primaryBg: '#043D63',
        primaryText: '#ffffff',
        primaryHoverBg: '#032d4a',
        secondaryBg: '#ffffff',
        secondaryText: '#0f172a',
        disabledBg: '#cbd5e1',
      },
      scrollbar: {
        trackBg: '#f1f5f9',
        thumbBg: '#94a3b8',
        borderColor: '#cbd5e1',
      },
    });
    configServiceSpy = jasmine.createSpyObj<ConfigService>('ConfigService', ['getConfig']);
    configServiceSpy.getConfig.and.returnValue(of([]));
    chartRendererSpy = jasmine.createSpyObj<ChartRendererService>('ChartRendererService', ['renderChart']);
    responsiveLayoutServiceMock = {
      reflow$: new Subject<void>().asObservable(),
    };

    globalFilterServiceMock = {
      filter$: filterSubject.asObservable(),
      getCurrentFilters: () => ({ queryParams: {}, requestParams: {} }),
      updateFilterSelection: jasmine.createSpy('updateFilterSelection'),
    };
    themeServiceMock = {
      theme$: themeSubject.asObservable(),
      resolve: jasmine.createSpy('resolve').and.callFake(() => themeSubject.value),
      applyThemeTokensTo: jasmine.createSpy('applyThemeTokensTo'),
    };

    await TestBed.configureTestingModule({
      imports: [ConfigDrivenSuperTableComponent],
      providers: [
        { provide: ConfigService, useValue: configServiceSpy },
        { provide: ChartRendererService, useValue: chartRendererSpy },
        { provide: ResponsiveLayoutService, useValue: responsiveLayoutServiceMock },
        { provide: GlobalFilterService, useValue: globalFilterServiceMock },
        { provide: ThemeService, useValue: themeServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfigDrivenSuperTableComponent);
    component = fixture.componentInstance;
  });

  it('applies default sorting and computes freeze offsets', () => {
    fixture.componentRef.setInput('data', {
      defaultSort: { key: 'amount', direction: 'desc' },
      freezePane: { leftColumns: 2 },
      columns: [
        { key: 'region', width: 120 },
        { key: 'owner', width: 100 },
        { key: 'amount', width: 90, type: 'number' },
      ],
      rows: [
        { region: 'APAC', owner: 'Ava', amount: 110 },
        { region: 'EMEA', owner: 'Noah', amount: 240 },
      ],
    });

    fixture.detectChanges();

    expect(component.flatRows[0].source.region).toBe('EMEA');
    expect(component.getColumnLeftOffset(1)).toBe(120);
    expect(component.getFrozenRowTopOffset(0)).toBe(component.headerRowHeight);
    expect(configServiceSpy.getConfig).not.toHaveBeenCalled();
  });

  it('respects row-level editability key and cell overrides', () => {
    fixture.componentRef.setInput('data', {
      editable: true,
      rowEditableKey: 'canEdit',
      columns: [
        { key: 'name', editable: true },
        { key: 'notes', type: 'textarea', editable: true },
      ],
      rows: [
        {
          name: 'Locked Row',
          notes: 'No edits',
          canEdit: false,
        },
        {
          name: 'Mixed Row',
          notes: 'Allowed',
          canEdit: true,
          _cellConfig: {
            name: { editable: false },
          },
        },
      ],
    });

    fixture.detectChanges();

    const nameColumn = component.visibleColumns[0];
    const notesColumn = component.visibleColumns[1];

    expect(component.isCellEditable(component.flatRows[0].source, nameColumn)).toBeFalse();
    expect(component.isCellEditable(component.flatRows[0].source, notesColumn)).toBeFalse();
    expect(component.isCellEditable(component.flatRows[1].source, nameColumn)).toBeFalse();
    expect(component.isCellEditable(component.flatRows[1].source, notesColumn)).toBeTrue();
  });

  it('supports drill-down rows with toggle expand and collapse', () => {
    fixture.componentRef.setInput('data', {
      drillDown: {
        enabled: true,
        childKey: 'children',
        defaultExpandedLevel: 1,
      },
      columns: [{ key: 'name' }],
      rows: [
        {
          id: 'root',
          name: 'Root',
          children: [
            { id: 'child-1', name: 'Child 1' },
            { id: 'child-2', name: 'Child 2' },
          ],
        },
      ],
    });

    fixture.detectChanges();

    expect(component.flatRows.length).toBe(3);
    component.toggleRow(component.flatRows[0]);
    expect(component.flatRows.length).toBe(1);
  });

  it('keeps the serial header in the first column when other columns are grouped', () => {
    fixture.componentRef.setInput('data', {
      columns: [
        { key: '__serial', type: 'serial', width: 92 },
        { key: 'account', label: 'Account', width: 140 },
        { key: 'owner', label: 'Owner', width: 120 },
      ],
      columnGroups: [
        {
          label: 'Details',
          columns: ['account', 'owner'],
        },
      ],
      rows: [{ id: 'row-1', account: 'Apex', owner: 'Mila' }],
    });

    fixture.detectChanges();

    expect(component.headerRows[0][0].key).toBe('__serial');
    expect(component.headerRows[0][0].label).toBe('Serial N');
    expect(component.headerRows[0][0].widthPx).toBe(92);
    expect(component.headerRows[0][1].label).toBe('Details');
  });

  it('selects every serial row from the header checkbox', () => {
    fixture.componentRef.setInput('data', {
      columns: [{ key: '__serial', type: 'serial', selectionKey: '_selected' }],
      rows: [
        {
          id: 'root',
          name: 'Root',
          children: [{ id: 'child', name: 'Child' }],
        },
      ],
    });

    fixture.detectChanges();

    const serialColumn = component.visibleColumns[0];
    component.onSelectAllRowsChange(serialColumn, {
      preventDefault: () => undefined,
      stopPropagation: () => undefined,
      target: { checked: true },
    } as unknown as Event);

    expect(component.isAllRowsSelected(serialColumn)).toBeTrue();
    expect(component.getSelectedRowIds()).toEqual(['root', 'root::child']);
  });

  it('routes toolbar selection through global filter service', () => {
    fixture.componentRef.setInput('data', {
      widgetId: 'table-widget',
      controls: [
        {
          key: 'regionSelector',
          label: 'Region',
          type: 'select',
          filterKey: 'region',
          options: ['APAC', 'EMEA'],
        },
      ],
      columns: [{ key: 'region' }],
      rows: [{ region: 'APAC' }],
    });

    fixture.detectChanges();

    component.onControlValueChange(component.controls[0], {
      target: { value: 'EMEA' },
    } as unknown as Event);

    expect(globalFilterServiceMock.updateFilterSelection).toHaveBeenCalledWith(
      'region',
      ['EMEA'],
      false,
      'table-widget',
      true,
      undefined,
    );
  });

  it('supports dynamic chart component type in chart cells', () => {
    fixture.componentRef.setInput('data', {
      columns: [{ key: 'insight', type: 'chart' }],
      rows: [
        {
          insight: {
            type: 'donut-chart',
            data: {
              type: 'donut-chart',
              apiUrl: 'assets/charts-config/donut.json',
              method: 'get',
            },
          },
        },
      ],
    });

    fixture.detectChanges();

    const chart = component.resolveChartConfig(component.flatRows[0].source, component.visibleColumns[0]);
    expect(component.isInlineMiniChart(chart)).toBeFalse();
  });

  it('applies scoped theme tokens from the shared theme service', () => {
    fixture.componentRef.setInput('data', {
      themeOverrides: {
        table: {
          headerBg: '#123456',
        },
      },
      columns: [{ key: 'name' }],
      rows: [{ name: 'Alpha' }],
    });

    fixture.detectChanges();

    expect(themeServiceMock.resolve).toHaveBeenCalledWith(
      jasmine.objectContaining({
        table: jasmine.objectContaining({ headerBg: '#123456' }),
      }),
    );
    expect(themeServiceMock.applyThemeTokensTo).toHaveBeenCalledWith(themeSubject.value, fixture.nativeElement);
  });

  it('uses theme CSS variables for sticky cell backgrounds in dark mode too', () => {
    fixture.componentRef.setInput('data', {
      freezePane: { topRows: 1, leftColumns: 1 },
      columns: [{ key: 'name', width: 140 }],
      rows: [{ name: 'Alpha' }],
    });

    fixture.detectChanges();

    const style = component.getBodyCellStyle(component.flatRows[0], 0, component.visibleColumns[0], 0);

    expect(style['background']).toBe('var(--dvm-table-row-bg, #ffffff)');
    expect(style['color']).toBe('var(--dvm-content-text, #0f172a)');
  });

  it('normalizes nested table chart aliases to the new component type', () => {
    fixture.componentRef.setInput('data', {
      columns: [
        {
          key: 'nested',
          type: 'chart',
          chart: {
            typeSourcePath: 'widgetType',
            typeMap: {
              embedded: 'super-table',
            },
            typeConfigMap: {
              'config-driven-super-table': {
                columns: [{ key: 'metric' }, { key: 'value', type: 'number' }],
                tableHeight: 180,
              },
            },
            dataPath: 'payload',
          },
        },
      ],
      rows: [
        {
          widgetType: 'embedded',
          payload: [
            { metric: 'Quality', value: 82 },
            { metric: 'Delivery', value: 76 },
          ],
        },
      ],
    });

    fixture.detectChanges();

    const chart = component.resolveChartConfig(component.flatRows[0].source, component.visibleColumns[0]);
    expect(chart?.type).toBe('config-driven-super-table');
  });
});


