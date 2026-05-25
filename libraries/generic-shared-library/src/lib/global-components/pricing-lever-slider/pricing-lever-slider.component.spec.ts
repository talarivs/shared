import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PricingLeverSliderComponent } from './pricing-lever-slider.component';

describe('PricingLeverSliderComponent', () => {
  let component: PricingLeverSliderComponent;
  let fixture: ComponentFixture<PricingLeverSliderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PricingLeverSliderComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PricingLeverSliderComponent);
    component = fixture.componentInstance;
    component.data = {
      title: 'Pricing lever - Finalized Pricing Action',
      highlightText: '(User Input)',
      min: 2,
      max: 4,
      step: 0.01,
      defaultValue: 2.75,
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
