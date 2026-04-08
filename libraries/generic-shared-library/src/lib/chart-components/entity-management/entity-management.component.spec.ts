import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, Subject } from 'rxjs';

import { EntityManagementComponent } from './entity-management.component';
import { GlobalFilterService } from '../../shared-services/global-filter-service';
import { ConfigService } from '../../shared-services/config.service';

// Mock GlobalFilterService
class MockGlobalFilterService {
  updateFilterSelection(key: string, values: any[]) {}
  filter$ = of({});
}

describe('EntityManagementComponent', () => {
  let component: EntityManagementComponent;
  let fixture: ComponentFixture<EntityManagementComponent>;
  let globalFilterService: GlobalFilterService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EntityManagementComponent, HttpClientTestingModule],
      providers: [
        { provide: GlobalFilterService, useClass: MockGlobalFilterService },
        { provide: ConfigService, useValue: { getApi: () => of([]) } }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EntityManagementComponent);
    component = fixture.componentInstance;
    globalFilterService = TestBed.inject(GlobalFilterService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call globalFilterService.updateFilterSelection on selectRecord if widgetId is present', () => {
    const spy = spyOn(globalFilterService, 'updateFilterSelection');
    const testRecord = { id: 1, name: 'Test' };
    component.data = { widgetId: 'widget1' };

    component.selectRecord(testRecord);

    expect(spy).toHaveBeenCalledWith('widget1', [testRecord], false, 'widget1');
  });

  it('should not call globalFilterService.updateFilterSelection on selectRecord if widgetId is not present', () => {
    const spy = spyOn(globalFilterService, 'updateFilterSelection');
    const testRecord = { id: 1, name: 'Test' };
    component.data = {};

    component.selectRecord(testRecord);

    expect(spy).not.toHaveBeenCalled();
  });

  it('should call globalFilterService.updateFilterSelection on onDropdownSelectionChange', () => {
    const spy = spyOn(globalFilterService, 'updateFilterSelection');
    component.data = { widgetId: 'widget1' };
    const dropdownKey = 'entity';
    const selectedValue = 'sys PGM';

    component.onDropdownSelectionChange(dropdownKey, selectedValue);

    expect(spy).toHaveBeenCalledWith(dropdownKey, [selectedValue], false, 'widget1');
  });

  it('should update headerTitle on onDropdownSelectionChange if dropdownKey is "entity"', () => {
    component.data = { widgetId: 'widget1', header: { title: 'Initial Title' } };
    fixture.detectChanges(); // To initialize headerTitle in ngOnInit
    
    expect(component.headerTitle).toBe('Initial Title');

    const dropdownKey = 'entity';
    const selectedValue = 'New Title';

    component.onDropdownSelectionChange(dropdownKey, selectedValue);

    expect(component.headerTitle).toBe('New Title');
  });

  it('should not update headerTitle on onDropdownSelectionChange if dropdownKey is not "entity"', () => {
    component.data = { widgetId: 'widget1', header: { title: 'Initial Title' } };
    fixture.detectChanges(); // To initialize headerTitle in ngOnInit
    
    expect(component.headerTitle).toBe('Initial Title');

    const dropdownKey = 'model';
    const selectedValue = 'New Model';

    component.onDropdownSelectionChange(dropdownKey, selectedValue);

    expect(component.headerTitle).toBe('Initial Title');
  });
});
