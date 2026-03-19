import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TreeDrillDownComponent } from './tree-drill-down.component';

describe('TreeDrillDownComponent', () => {
  let component: TreeDrillDownComponent;
  let fixture: ComponentFixture<TreeDrillDownComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TreeDrillDownComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TreeDrillDownComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
