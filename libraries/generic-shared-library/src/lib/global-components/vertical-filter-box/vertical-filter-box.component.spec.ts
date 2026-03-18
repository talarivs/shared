import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VerticalFilterBoxComponent } from './vertical-filter-box.component';

describe('VerticalFilterBoxComponent', () => {
  let component: VerticalFilterBoxComponent;
  let fixture: ComponentFixture<VerticalFilterBoxComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VerticalFilterBoxComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VerticalFilterBoxComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
