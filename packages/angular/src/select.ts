import {
  afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, Directive, ElementRef, forwardRef, inject,
  Injector, input, type OnInit, Renderer2, signal, viewChild, ViewContainerRef,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { followPage, place } from './place.js';
import { searchable } from './text.js';

const MAX_HEIGHT = 320;
let count = 0;

export interface RotorOption<T = unknown> {
  value: T;
  label: string;
  disabled?: boolean;
}

/**
 * Turns a text input into a select with search. The form control holds the `value` of the chosen
 * option, or `null`.
 */
@Directive({
  selector: 'input[rotorSelect]',
  exportAs: 'rotorSelect',
  host: {
    role: 'combobox', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false',
    'aria-autocomplete': 'list', 'aria-haspopup': 'listbox',
    '[attr.aria-expanded]': 'isOpen()', '[attr.aria-controls]': 'listId',
    '[attr.aria-activedescendant]': 'isOpen() && active() >= 0 ? optionId(active()) : null',
    '[value]': 'query() ?? label()',
    '(click)': 'onClick()', '(input)': 'onInput()', '(keydown)': 'onKey($event)', '(blur)': 'onBlur()',
  },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RotorSelect), multi: true }],
})
export class RotorSelect<T = unknown> implements ControlValueAccessor, OnInit {
  readonly options = input.required<readonly RotorOption<T>[]>({ alias: 'rotorSelect' });
  /** Shown when nothing matches the search. */
  readonly emptyText = input('No results');

  private readonly opened = signal(false);
  readonly isOpen = this.opened.asReadonly();

  /** @internal */
  readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  /** @internal */
  readonly listId = `rotor-select-${++count}`;
  /** @internal */
  readonly value = signal<T | null>(null);
  /** @internal */
  readonly active = signal(-1);
  /** @internal What the user has typed since the list opened. */
  readonly query = signal<string | null>(null);
  protected readonly label = computed(() => this.options().find((option) => Object.is(option.value, this.value()))?.label ?? '');
  /** @internal */
  readonly matches = computed(() => {
    const words = searchable(this.query() ?? '');
    if (!words) return this.options();
    // The start of the label comes first, then the start of a word, with or without the Arabic article.
    const rank = (label: string): number => (label.startsWith(words) ? 0 : ` ${label}`.includes(` ${words}`) || ` ${label}`.includes(` ال${words}`) ? 1 : label.includes(words) ? 2 : 3);
    const ranked = this.options().map((option) => ({ option, rank: rank(searchable(option.label)) }));
    return ranked.filter((item) => item.rank < 3).sort((a, b) => a.rank - b.rank).map((item) => item.option);
  });

  private readonly renderer = inject(Renderer2);
  private readonly injector = inject(Injector);
  private readonly container = inject(ViewContainerRef);
  private emit: (value: T | null) => void = () => {};
  private touched: () => void = () => {};

  ngOnInit(): void {
    this.container.createComponent(RotorOptions, { injector: this.injector });
  }

  /** @internal */
  optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  /** @internal */
  choose(option: RotorOption<T>): void {
    if (option.disabled) return;
    this.change(option.value);
    this.close();
  }

  writeValue(value: T | null): void {
    this.value.set(value ?? null);
    this.query.set(null);
  }

  registerOnChange(emit: (value: T | null) => void): void {
    this.emit = emit;
  }

  registerOnTouched(touched: () => void): void {
    this.touched = touched;
  }

  setDisabledState(disabled: boolean): void {
    this.renderer.setProperty(this.element, 'disabled', disabled);
    if (disabled) this.close();
  }

  protected onClick(): void {
    if (this.isOpen() || this.element.readOnly) return;
    this.open();
    // Typing then replaces the current choice.
    this.element.select();
  }

  protected onInput(): void {
    this.query.set(this.element.value);
    this.opened.set(true);
    this.active.set(this.element.value.trim() ? this.matches().findIndex((option) => !option.disabled) : -1);
  }

  protected onKey(event: KeyboardEvent): void {
    // Keys that belong to an input method, such as Enter to accept a word.
    if (event.isComposing || this.element.readOnly) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (this.isOpen()) this.move(event.key === 'ArrowDown' ? 1 : -1);
      else {
        this.open();
        if (this.active() < 0) this.move(event.key === 'ArrowDown' ? 1 : -1);
      }
    } else if (!this.isOpen()) return;
    else if (event.key === 'Enter') {
      const option = this.matches()[this.active()];
      if (option) this.choose(option);
      else if (!this.element.value.trim()) this.finish();
    } else if (event.key === 'Escape') this.close();
    else return;
    event.preventDefault();
  }

  protected onBlur(): void {
    this.finish();
    this.touched();
  }

  private open(): void {
    this.opened.set(true);
    this.active.set(this.matches().findIndex((option) => Object.is(option.value, this.value())));
  }

  private close(): void {
    this.opened.set(false);
    this.query.set(null);
  }

  /** Accepts a cleared field or a label typed in full. Anything else goes back to the last choice. */
  private finish(): void {
    const query = this.query();
    if (query !== null) {
      const words = searchable(query);
      const typed = this.options().find((option) => !option.disabled && searchable(option.label) === words);
      if (!words) this.change(null);
      else if (typed) this.change(typed.value);
    }
    this.close();
  }

  private change(value: T | null): void {
    if (Object.is(value, this.value())) return;
    this.value.set(value);
    this.emit(value);
  }

  private move(step: 1 | -1): void {
    const matches = this.matches();
    let at = this.active() < 0 && step < 0 ? 0 : this.active();
    for (let tries = 0; tries < matches.length; tries++) {
      at = (at + step + matches.length) % matches.length;
      if (!matches[at]!.disabled) return this.active.set(at);
    }
  }
}

/** @internal The list under a `rotorSelect` input. */
@Component({
  selector: 'rotor-options',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Keeps focus in the input while the list is pressed or scrolled.
  host: { class: 'r-options', popover: 'manual', '(mousedown)': '$event.preventDefault()' },
  template: `
    <div #list role="listbox" tabindex="-1" [id]="select.listId" [attr.aria-label]="name()" [hidden]="!select.matches().length">
      @if (select.isOpen()) {
        @for (option of select.matches(); track $index) {
          <div role="option" [id]="select.optionId($index)" [attr.aria-selected]="isChosen(option)" [attr.aria-disabled]="option.disabled || null" [attr.data-active]="$index === select.active() || null" (click)="select.choose(option)"><bdi>{{ option.label }}</bdi></div>
        }
      }
    </div>
    <div role="status">@if (select.isOpen() && !select.matches().length) { <p>{{ select.emptyText() }}</p> }</div>`,
})
export class RotorOptions {
  protected readonly select = inject<RotorSelect>(RotorSelect);
  protected readonly name = signal<string | null>(null);
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  constructor() {
    const panel = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const { select } = this;
    const input = select.element;
    const update = (): void => place(panel, input, { fill: MAX_HEIGHT, scroller: this.list().nativeElement });
    let stop: (() => void) | null = null;
    inject(DestroyRef).onDestroy(() => stop?.());

    afterRenderEffect(() => {
      select.matches();
      if (!select.isOpen()) {
        stop?.();
        stop = null;
        if (panel.matches(':popover-open')) panel.hidePopover();
        return;
      }
      if (!stop) {
        panel.showPopover();
        stop = followPage(panel, update);
        this.name.set(input.ariaLabel || input.labels?.[0]?.textContent?.trim() || null);
      }
      update();
      const option = document.getElementById(select.optionId(select.active()));
      if (!option) return;
      const list = this.list().nativeElement;
      const [box, view] = [option.getBoundingClientRect(), list.getBoundingClientRect()];
      if (box.top < view.top) list.scrollTop -= view.top - box.top;
      else if (box.bottom > view.bottom) list.scrollTop += box.bottom - view.bottom;
    });
  }

  protected isChosen(option: RotorOption): boolean {
    return Object.is(option.value, this.select.value());
  }
}
