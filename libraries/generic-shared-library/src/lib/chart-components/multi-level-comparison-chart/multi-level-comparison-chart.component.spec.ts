import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MultiLevelComparisonChartComponent } from './multi-level-comparison-chart.component';

describe('MultiLevelComparisonChartComponent', () => {
  let component: MultiLevelComparisonChartComponent;
  let fixture: ComponentFixture<MultiLevelComparisonChartComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MultiLevelComparisonChartComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MultiLevelComparisonChartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
