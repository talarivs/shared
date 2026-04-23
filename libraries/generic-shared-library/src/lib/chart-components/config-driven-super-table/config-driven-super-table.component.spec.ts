import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { ConfigDrivenSuperTableComponent } from './config-driven-super-table.component';
import { ConfigService } from '../../shared-services/config.service';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ChartRendererService } from '../../shared-services/chart-renderer.service';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';

describe('ConfigDrivenSuperTableComponent', () => {
  let component: ConfigDrivenSuperTableComponent;
  let fixture: ComponentFixture<ConfigDrivenSuperTableComponent>;
  let filterSubject: Subject<any>;
  let configServiceSpy: jasmine.SpyObj<ConfigService>;
  let chartRendererSpy: jasmine.SpyObj<ChartRendererService>;
  let responsiveLayoutServiceMock: any;
  let globalFilterServiceMock: any;

  beforeEach(async () => {
    filterSubject = new Subject<any>();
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

    await TestBed.configureTestingModule({
      imports: [ConfigDrivenSuperTableComponent],
      providers: [
        { provide: ConfigService, useValue: configServiceSpy },
        { provide: ChartRendererService, useValue: chartRendererSpy },
        { provide: ResponsiveLayoutService, useValue: responsiveLayoutServiceMock },
        { provide: GlobalFilterService, useValue: globalFilterServiceMock },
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


