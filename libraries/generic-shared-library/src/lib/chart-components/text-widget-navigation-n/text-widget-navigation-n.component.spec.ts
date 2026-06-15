import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import * as ChartWrapperService from '../../shared-services/chart-wrapper.service';

import { TextWidgetNavigationNComponent } from './text-widget-navigation-n.component';

describe('TextWidgetNavigationNComponent', () => {
  let component: TextWidgetNavigationNComponent;
  let fixture: ComponentFixture<TextWidgetNavigationNComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TextWidgetNavigationNComponent],
      providers: [provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TextWidgetNavigationNComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should render configured navigation options directly', () => {
    component.data = {
      text: 'Open screens',
      options: [
        { label: 'Customer Planning', route: '/pat_luke/customer-planning' },
        { label: 'Chat', route: '/chat' },
      ],
    };
    fixture.detectChanges();

    expect(fixture.debugElement.queryAll(By.css('.option-btn')).length).toBe(2);
  });

  it('should navigate using the clicked option config', () => {
    const navigateSpy = spyOn(ChartWrapperService, 'executeNavigationFromConfig').and.returnValue(true);

    component.data = {
      text: 'Open screens',
      options: [{ label: 'Chat', route: '/chat' }],
    };
    fixture.detectChanges();

    fixture.debugElement.query(By.css('.option-btn')).nativeElement.click();

    expect(navigateSpy).toHaveBeenCalled();
    expect(navigateSpy.calls.mostRecent().args[1].navigateTo).toBe('/chat');
  });
});
