import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { RangeBidirectionalSliderComponent } from './range-bidirectional-slider.component';

describe('RangeBidirectionalSliderComponent', () => {
  let component: RangeBidirectionalSliderComponent;
  let fixture: ComponentFixture<RangeBidirectionalSliderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RangeBidirectionalSliderComponent],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RangeBidirectionalSliderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should clamp default value within configured bounds', () => {
    component.data = { min: -100, max: 100, defaultValue: 250 };
    component.ngOnChanges({
      data: {
        currentValue: component.data,
        previousValue: undefined,
        firstChange: false,
        isFirstChange: () => false,
      },
    });

    expect(component.value).toBe(100);
  });
});
