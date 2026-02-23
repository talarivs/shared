import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MultiselectToggle } from './multiselect-toggle';

describe('MultiselectToggle', () => {
  let component: MultiselectToggle;
  let fixture: ComponentFixture<MultiselectToggle>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MultiselectToggle]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MultiselectToggle);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
