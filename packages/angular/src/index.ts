import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute, Directive, ElementRef, forwardRef, inject, input, numberAttribute,
  type OnChanges, type OnDestroy, PLATFORM_ID, Renderer2,
} from '@angular/core';
import {
  type AbstractControl, type ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR,
  type ValidationErrors, type Validator,
} from '@angular/forms';
import {
  attachInput, cleanValue, formatValue, isValidValue,
  type FieldOptions, type FieldType, type InputField,
} from '@rotorui/inputs';

export { type RotorCalendar } from './calendar.js';
export { RotorDate, type RotorDateLabels, RotorDateTrigger } from './date.js';
export { RotorDialog, RotorDialogTrigger } from './dialog.js';
export { RotorMenu, RotorMenuItem, RotorMenuTrigger } from './menu.js';
export { type RotorOption, RotorSelect } from './select.js';
export { RotorTab, RotorTabList, RotorTabPanel, RotorTabs } from './tabs.js';

/**
 * Makes a text input safe for phone, email, IBAN, amount or one-time-code values in any
 * page direction. The form control holds the clean value.
 */
@Directive({
  selector: 'input[rotorInput]',
  exportAs: 'rotorInput',
  host: { '(input)': 'onInput()', '(blur)': 'onTouched()' },
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RotorInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => RotorInput), multi: true },
  ],
})
export class RotorInput implements ControlValueAccessor, Validator, OnChanges, OnDestroy {
  readonly rotorInput = input.required<FieldType>();
  /** Amount: most digits allowed after the decimal point. */
  readonly decimals = input(2, { transform: (value: unknown) => numberAttribute(value, 2) });
  /** Amount: allow values below zero. */
  readonly allowNegative = input(false, { transform: booleanAttribute });
  /** One-time code: number of digits. */
  readonly codeLength = input(6, { transform: (value: unknown) => numberAttribute(value, 6) });

  private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private field: InputField | null = null;
  private emit: (value: string) => void = () => {};
  private revalidate: () => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnChanges(): void {
    this.field?.destroy();
    this.field = this.isBrowser ? attachInput(this.element, this.options()) : null;
    this.revalidate();
  }

  ngOnDestroy(): void {
    this.field?.destroy();
  }

  protected onInput(): void {
    this.emit(cleanValue(this.element.value, this.options()));
  }

  writeValue(value: unknown): void {
    const text = value === null || value === undefined ? '' : String(value);
    this.renderer.setProperty(this.element, 'value', formatValue(text, this.options()));
  }

  registerOnChange(emit: (value: string) => void): void {
    this.emit = emit;
  }

  registerOnTouched(touched: () => void): void {
    this.onTouched = touched;
  }

  setDisabledState(disabled: boolean): void {
    this.renderer.setProperty(this.element, 'disabled', disabled);
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const value = control.value === null || control.value === undefined ? '' : String(control.value);
    return !value || isValidValue(value, this.options()) ? null : { rotorInput: { type: this.rotorInput() } };
  }

  registerOnValidatorChange(revalidate: () => void): void {
    this.revalidate = revalidate;
  }

  private options(): FieldOptions {
    return {
      type: this.rotorInput(),
      decimals: this.decimals(),
      allowNegative: this.allowNegative(),
      length: this.codeLength(),
    };
  }
}
