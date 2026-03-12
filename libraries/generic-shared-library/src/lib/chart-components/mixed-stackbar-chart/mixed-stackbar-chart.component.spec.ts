import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MixedStackbarChartComponent } from './mixed-stackbar-chart.component';

describe('MixedStackbarChartComponent', () => {
  let component: MixedStackbarChartComponent;
  let fixture: ComponentFixture<MixedStackbarChartComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MixedStackbarChartComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MixedStackbarChartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
