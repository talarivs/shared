import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ConfigService } from '../../shared-services/config.service';

type FormFieldOption = string | { label: string; value: string };

interface FormFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'email' | 'tel' | 'textarea';
  placeholder?: string;
  required?: boolean;
  defaultValue?: any;
  colSpan?: number;
  options?: FormFieldOption[];
  optionsApiUrl?: string;
}

interface FormStepConfig {
  number?: number | string;
  label: string;
  active?: boolean;
}

interface ConfigurableFormConfig {
  title?: string;
  description?: string;
  headerColor?: string;
  height?: string;
  alignment?: 'left' | 'center' | 'right';
  steps?: FormStepConfig[];
  fields?: FormFieldConfig[];
  submitLabel?: string;
  method?: string;
  layout?: {
    columns?: number;
    gap?: string;
  };
  // Submit-specific
  submitFunctionName?: string;
  submitNavigateTo?: string;    // Angular route to navigate to after successful submit
  entity?: string;
  workflowId?: string;
  batchId?: string;
  version?: string;
  functionName?: string;
}

@Component({
  selector: 'app-configurable-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatSnackBarModule],
  templateUrl: './configurable-form.component.html',
  styleUrl: './configurable-form.component.scss',
})
export class ConfigurableFormComponent implements OnInit, OnChanges {
  @Input() data?: ConfigurableFormConfig & { apiUrl?: string };
  @Output() submitted = new EventEmitter<Record<string, any>>();

  form = new FormGroup({});
  fields: FormFieldConfig[] = [];
  steps: FormStepConfig[] = [];
  title = '';
  description = '';
  headerColor = '';
  height = '';
  alignment: 'left' | 'center' | 'right' = 'left';
  submitLabel = 'Submit';
  isLoading = false;
  isSubmitting = false;
  submitSuccess = false;
  submitError = false;

  constructor(
    private configService: ConfigService,
    private router: Router,
    private snackBar: MatSnackBar
  ) { }

  ngOnInit(): void {
    this.initializeForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] && !changes['data']?.isFirstChange()) {
      this.initializeForm();
    }
  }

  get layoutColumns(): number {
    return this.data?.layout?.columns || 2;
  }

  get layoutGap(): string {
    return this.data?.layout?.gap || '24px';
  }

  trackByKey(_: number, field: FormFieldConfig): string {
    return field.key;
  }

  isFieldInvalid(field: FormFieldConfig): boolean {
    const control = this.form.get(field.key);
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  getOptionLabel(option: FormFieldOption): string {
    return typeof option === 'string' ? option : option.label;
  }

  getOptionValue(option: FormFieldOption): string {
    return typeof option === 'string' ? option : option.value;
  }

  getFieldType(field: FormFieldConfig): string {
    return field.type === 'select' || field.type === 'textarea' ? 'text' : field.type;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const formValues = this.form.getRawValue();

    // If an apiUrl is configured, POST form values through the standard payload pipeline
    if (this.data?.apiUrl) {
      this.isSubmitting = true;
      this.submitSuccess = false;
      this.submitError = false;

      // Build a data context that swaps in submitFunctionName as the endpoint.
      // requestData is nulled out so the fetch-time default (e.g. {name:"All"})
      // is NOT included — only the user's form values go into requestData.
      const submitData: any = {
        ...this.data,
        functionName: (this.data as any).submitFunctionName || (this.data as any).functionName,
        requestData: null,          // suppress fetch-time requestData on submit
        customPayload: formValues,  // form values become the requestData content
      };

      this.configService.getConfig(this.data.apiUrl, submitData, undefined, 'post').subscribe({
        next: (response: any) => {
          this.isSubmitting = false;
          this.submitSuccess = true;
          this.submitted.emit(formValues);

          this.snackBar.open('New Customer Onboarded successfully!', 'Close', {
            duration: 4000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom',
            panelClass: ['large-snackbar']
          });

          // Navigate to the configured route after a successful submit
          const navigateTo = (this.data as any)?.submitNavigateTo;
          if (navigateTo) {
            this.router.navigate([navigateTo]);
          }
        },
        error: () => {
          this.isSubmitting = false;
          this.submitError = true;
        },
      });
    } else {
      // Fallback: just emit if no API is configured
      this.submitted.emit(formValues);
    }
  }

  private initializeForm(): void {
    if (!this.data) {
      return;
    }

    if (this.data.apiUrl) {
      this.isLoading = true;
      const method = this.data?.method || 'get';
      this.configService.getConfig(this.data.apiUrl, this.data, undefined, method).subscribe({
        next: (apiResponse: any) => {
          this.applyConfig(this.mergeConfig(apiResponse as ConfigurableFormConfig));
          this.mapApiResponseToFieldOptions(apiResponse);
          this.isLoading = false;
        },
        error: () => {
          this.applyConfig(this.mergeConfig());
          this.isLoading = false;
        },
      });
      return;
    }

    this.applyConfig(this.mergeConfig());
  }

  private mergeConfig(apiConfig?: ConfigurableFormConfig): ConfigurableFormConfig {
    const dataConfig = this.data || {};
    return {
      ...apiConfig,
      ...dataConfig,
      fields: dataConfig.fields || apiConfig?.fields || [],
      steps: dataConfig.steps || apiConfig?.steps || [],
    };
  }

  private applyConfig(config: ConfigurableFormConfig): void {
    this.title = config.title || '';
    this.description = config.description || '';
    this.headerColor = config.headerColor || '';
    this.height = config.height || '';
    this.alignment = config.alignment || 'left';
    this.fields = config.fields || [];
    this.steps = config.steps || [];
    this.submitLabel = config.submitLabel || 'Submit';
    this.buildFormGroup();
    this.loadFieldOptions();
  }

  private buildFormGroup(): void {
    const group: { [key: string]: FormControl } = {};

    this.fields.forEach((field) => {
      const validators = field.required ? [Validators.required] : [];
      const defaultValue = field.defaultValue ?? (field.type === 'select' ? '' : '');
      group[field.key] = new FormControl(defaultValue, validators);
    });

    this.form = new FormGroup(group);
  }

  /**
   * Maps keys from the API response directly to matching select field options.
   * If the response contains a key that matches a field's `key` and that field
   * has no static options, the response value (array) is used as the options.
   */
  private mapApiResponseToFieldOptions(apiResponse: any): void {
    if (!apiResponse || typeof apiResponse !== 'object' || Array.isArray(apiResponse)) {
      return;
    }
    this.fields.forEach((field) => {
      if (field.type === 'select' && (!field.options || field.options.length === 0)) {
        const raw = apiResponse[field.key];
        if (raw !== undefined && raw !== null) {
          const rawArr = Array.isArray(raw) ? raw : [raw];
          // Coerce numbers/booleans to strings so getOptionLabel/getOptionValue work correctly
          field.options = rawArr.map((v: any) => (typeof v === 'string' ? v : String(v)));
        }
      }
    });
  }

  private loadFieldOptions(): void {
    this.fields.forEach((field) => {
      if (!field.optionsApiUrl || (field.options && field.options.length > 0)) {
        return;
      }

      this.configService.getConfig(field.optionsApiUrl, undefined, undefined, 'get').subscribe({
        next: (response: any) => {
          const options = Array.isArray(response) ? response : response?.data;
          if (Array.isArray(options)) {
            field.options = options;
          }
        },
        error: () => {
          field.options = field.options || [];
        },
      });
    });
  }
}
