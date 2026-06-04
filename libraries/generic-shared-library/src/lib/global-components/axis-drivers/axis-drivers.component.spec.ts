import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AxisDriversComponent } from './axis-drivers.component';

describe('AxisDriversComponent', () => {
  let component: AxisDriversComponent;
  let fixture: ComponentFixture<AxisDriversComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AxisDriversComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AxisDriversComponent);
    component = fixture.componentInstance;
    component.data = {
      heading: 'X Axis Drivers',
      subheading: 'Competitiveness factors',
      rows: [
        { label: 'Cummins market share', status: 'Weak' },
        { label: 'Customer market share', status: 'Good' },
      ],
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
