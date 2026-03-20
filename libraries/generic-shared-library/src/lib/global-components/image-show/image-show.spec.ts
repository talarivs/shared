import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ImageShow } from './image-show';

describe('ImageShow', () => {
  let component: ImageShow;
  let fixture: ComponentFixture<ImageShow>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImageShow]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ImageShow);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
