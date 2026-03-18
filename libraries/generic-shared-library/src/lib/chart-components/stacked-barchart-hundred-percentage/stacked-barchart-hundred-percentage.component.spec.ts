import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StackedBarchartHundredPercentageComponent } from './stacked-barchart-hundred-percentage.component';

describe('StackedBarchartHundredPercentageComponent', () => {
  let component: StackedBarchartHundredPercentageComponent;
  let fixture: ComponentFixture<StackedBarchartHundredPercentageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StackedBarchartHundredPercentageComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StackedBarchartHundredPercentageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
