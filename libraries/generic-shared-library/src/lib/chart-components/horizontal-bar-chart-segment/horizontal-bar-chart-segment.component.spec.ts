import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HorizontalBarChartSegmentComponent } from './horizontal-bar-chart-segment.component';

describe('HorizontalBarChartSegmentComponent', () => {
  let component: HorizontalBarChartSegmentComponent;
  let fixture: ComponentFixture<HorizontalBarChartSegmentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HorizontalBarChartSegmentComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HorizontalBarChartSegmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
