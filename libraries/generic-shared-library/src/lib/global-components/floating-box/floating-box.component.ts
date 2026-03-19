import { Component, forwardRef, Input, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';

@Component({
  selector: 'app-floating-box',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatIconModule, MatCheckboxModule],
  templateUrl: './floating-box.component.html',
  styleUrls: ['./floating-box.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FloatingBoxComponent),
      multi: true,
    },
  ],
})
export class FloatingBoxComponent implements ControlValueAccessor {
  @Input() data: any;
  @Input() options: any[] = [];

  open = false;
  value: any[] = [];

  private onChange: (v: any) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(obj: any): void {
    this.value = obj || [];
  }
  registerOnChange(fn: any): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }
  setDisabledState?(isDisabled: boolean): void {}

  toggleOpen() {
    this.open = !this.open;
    if (this.open) this.onTouched();
  }

  optionToggle(opt: any, checked: boolean) {
    const idx = this.value?.indexOf(opt);
    if (checked && idx === -1) {
      this.value = [...(this.value || []), opt];
    } else if (!checked && idx > -1) {
      const copy = [...this.value];
      copy.splice(idx, 1);
      this.value = copy;
    }
    this.onChange(this.value);
  }

  isChecked(opt: any) {
    return (this.value || []).includes(opt);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(ev: MouseEvent) {
    const target = ev.target as HTMLElement;
    if (!target.closest('.floating-box') && this.open) {
      this.open = false;
    }
  }
}
