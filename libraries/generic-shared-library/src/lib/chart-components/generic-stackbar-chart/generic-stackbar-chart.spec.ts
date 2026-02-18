import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GenericStackbarChart } from './generic-stackbar-chart';

describe('GenericStackbarChart', () => {
  let component: GenericStackbarChart;
  let fixture: ComponentFixture<GenericStackbarChart>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GenericStackbarChart]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GenericStackbarChart);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
