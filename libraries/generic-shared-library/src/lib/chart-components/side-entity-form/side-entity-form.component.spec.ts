import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Subject } from 'rxjs';

import { SideEntityFormComponent } from './side-entity-form.component';
import { GlobalFilterService } from '../../shared-services/global-filter-service';

// Mock GlobalFilterService
class MockGlobalFilterService {
  private filterSubject = new Subject<any>();
  filter$ = this.filterSubject.asObservable();

  constructor() {
    this.filter$ = this.filterSubject.asObservable();
  }

  sendFilterData(data: any) {
    this.filterSubject.next(data);
  }
}

describe('SideEntityFormComponent', () => {
  let component: SideEntityFormComponent;
  let fixture: ComponentFixture<SideEntityFormComponent>;
  let mockGlobalFilterService: MockGlobalFilterService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SideEntityFormComponent, HttpClientTestingModule],
      providers: [
        { provide: GlobalFilterService, useClass: MockGlobalFilterService },
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SideEntityFormComponent);
    component = fixture.componentInstance;
    mockGlobalFilterService = TestBed.inject(GlobalFilterService) as unknown as MockGlobalFilterService;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize editableRecord from data input in ngOnInit', () => {
    const testRecord = { id: 1, name: 'Test' };
    component.data = { record: testRecord };
    fixture.detectChanges(); // This triggers ngOnInit
    expect(component.editableRecord).toEqual(testRecord);
  });

  it('should subscribe to filter$ if filterListner is provided', () => {
    spyOn(component['globalFilterService'].filter$, 'subscribe');
    component.data = { filterListner: ['widget1'] };
    fixture.detectChanges(); // This triggers ngOnInit
    expect(component['globalFilterService'].filter$.subscribe).toHaveBeenCalled();
  });

  it('should not subscribe to filter$ if filterListner is not provided', () => {
    spyOn(component['globalFilterService'].filter$, 'subscribe');
    component.data = {};
    fixture.detectChanges(); // This triggers ngOnInit
    expect(component['globalFilterService'].filter$.subscribe).not.toHaveBeenCalled();
  });

  it('should update editableRecord when filter data is received', () => {
    const testRecord = { id: 2, name: 'Filtered Record' };
    component.data = { filterListner: ['widget1'] };
    fixture.detectChanges(); // This triggers ngOnInit

    mockGlobalFilterService.sendFilterData({
      changedFilterKey: 'widget1',
      requestParams: { 'widget1': [testRecord] }
    });

    expect(component.editableRecord).toEqual(testRecord);
  });

  it('should generate formFields from record keys on init', () => {
    const testRecord = { id: 1, name: 'Test Name', item_code: 'T01' };
    component.data = { record: testRecord };
    fixture.detectChanges(); // This triggers ngOnInit
    
    expect(component.formFields).toEqual([
      { key: 'name', label: 'Name' },
      { key: 'item_code', label: 'Item Code' }
    ]);
  });

  it('should generate formFields when filter data is received', () => {
    const testRecord = { id: 1, name: 'Filtered Name', description: 'A test record' };
    component.data = { filterListner: ['widget1'] };
    fixture.detectChanges(); // This triggers ngOnInit

    mockGlobalFilterService.sendFilterData({
      changedFilterKey: 'widget1',
      requestParams: { 'widget1': [testRecord] }
    });

    expect(component.formFields).toEqual([
      { key: 'name', label: 'Name' },
      { key: 'description', label: 'Description' }
    ]);
  });

  it('should reset editableRecord to a fresh copy of originalRecord', () => {
    const initialRecord = { id: 1, name: 'Initial' };
    component.data = { record: initialRecord };
    fixture.detectChanges(); 
    
    // Modify the editable record
    component.editableRecord.name = 'Modified';
    
    // Ensure the original record is not affected (due to object reference)
    expect(component['originalRecord'].name).toEqual('Initial');

    component.resetForm();
    
    // Check that the editable record is restored
    expect(component.editableRecord.name).toEqual('Initial');

    // Check that it's a new object, not the same reference
    expect(component.editableRecord).not.toBe(component['originalRecord']);
  });

  it('should call resetForm when handleAction is called with "reset"', () => {
    spyOn(component, 'resetForm');
    component.handleAction('reset');
    expect(component.resetForm).toHaveBeenCalled();
  });

  it('should call saveForm when handleAction is called with "save"', () => {
    spyOn(component, 'saveForm');
    component.handleAction('save');
    expect(component.saveForm).toHaveBeenCalled();
  });

  it('should initialize sectionTitle from config or default', () => {
    component.data = { sections: [{ title: 'Config Title' }] };
    fixture.detectChanges(); // This triggers ngOnInit
    expect(component.sectionTitle).toBe('Config Title');

    component.data = {}; // No config title
    fixture.detectChanges();
    expect(component.sectionTitle).toBe('Details');
  });

  it('should update sectionTitle when entity dropdown selection is received', () => {
    component.data = {};
    fixture.detectChanges(); // This triggers ngOnInit
    
    mockGlobalFilterService.sendFilterData({
      changedFilterKey: 'entity',
      requestParams: { 'entity': ['New Entity Value'] }
    });

    expect(component.sectionTitle).toBe('New Entity Value');
  });

  it('should unsubscribe from all subscriptions on destroy', () => {
    component.data = { filterListner: ['widget1'] };
    fixture.detectChanges(); // This triggers ngOnInit
    spyOn(component['recordFilterSubscription'], 'unsubscribe');
    spyOn(component['dropdownFilterSubscription'], 'unsubscribe');
    component.ngOnDestroy();
    expect(component['recordFilterSubscription'].unsubscribe).toHaveBeenCalled();
    expect(component['dropdownFilterSubscription'].unsubscribe).toHaveBeenCalled();
  });
});
