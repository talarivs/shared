import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MbarMline } from './mbar-mline';

describe('MbarMline', () => {
  let component: MbarMline;
  let fixture: ComponentFixture<MbarMline>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MbarMline]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MbarMline);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
