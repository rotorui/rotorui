import {
  afterRenderEffect, booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, Directive, ElementRef,
  forwardRef, inject, Injector, input, model, type OnChanges, type OnInit, Renderer2, signal, ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import { type AbstractControl, type ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, type ValidationErrors, type Validator } from '@angular/forms';
import { stripInvisible, toLatinDigits } from '@rotorui/inputs';

import {
  addMonths, type DateOrder, fromIso, fromParts, monthLength, monthStart, parseTyped, RANGE, type RotorCalendar, today,
  toIso, toParts, weekday,
} from './calendar.js';
import { followPage, place } from './place.js';
import { plainButton } from './plain-button.js';

let count = 0;

/** The words of the calendar. Names of months and days come from the browser. */
export interface RotorDateLabels {
  open: string;
  previous: string;
  next: string;
  month: string;
  year: string;
  calendar: string;
  gregorian: string;
  hijri: string;
}

const LABELS: Record<string, RotorDateLabels> = {
  en: { open: 'Choose a date', previous: 'Previous month', next: 'Next month', month: 'Month', year: 'Year', calendar: 'Calendar', gregorian: 'Gregorian', hijri: 'Hijri' },
  ar: { open: 'اختيار التاريخ', previous: 'الشهر السابق', next: 'الشهر التالي', month: 'الشهر', year: 'السنة', calendar: 'التقويم', gregorian: 'ميلادي', hijri: 'هجري' },
  ur: { open: 'تاریخ منتخب کریں', previous: 'پچھلا مہینہ', next: 'اگلا مہینہ', month: 'مہینہ', year: 'سال', calendar: 'کیلنڈر', gregorian: 'عیسوی', hijri: 'ہجری' },
};

function readLocale(name: string): Intl.Locale {
  try {
    return new Intl.Locale(name);
  } catch {
    return new Intl.Locale('en');
  }
}

const formats = new Map<string, Intl.DateTimeFormat>();

function formatter(locale: Intl.Locale, calendar: RotorCalendar, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale} ${calendar} ${JSON.stringify(options)}`;
  let format = formats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, {
      ...options, timeZone: 'UTC', calendar: calendar === 'hijri' ? 'islamic-umalqura' : 'gregory', numberingSystem: locale.numberingSystem ?? 'latn',
    });
    formats.set(key, format);
  }
  return format;
}

/**
 * Makes a text input take a Gregorian or Hijri date. The form control holds a Gregorian
 * `YYYY-MM-DD` string, or `null`.
 */
@Directive({
  selector: 'input[rotorDate]',
  exportAs: 'rotorDate',
  host: {
    dir: 'ltr', inputmode: 'numeric', autocomplete: 'off', spellcheck: 'false', 'data-rotor-date': '',
    '[value]': 'text()',
    '(input)': 'onInput()', '(blur)': 'onBlur()', '(keydown)': 'onKey($event)',
  },
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RotorDate), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => RotorDate), multi: true },
  ],
})
export class RotorDate implements ControlValueAccessor, Validator, OnChanges, OnInit {
  readonly calendar = model<RotorCalendar>('gregorian');
  /** Accepts both calendars, and adds a switch between them. */
  readonly bothCalendars = input(false, { transform: booleanAttribute });
  /** First day that can be chosen, as `YYYY-MM-DD`. */
  readonly min = input<string | null>();
  /** Last day that can be chosen, as `YYYY-MM-DD`. */
  readonly max = input<string | null>();
  /** Returns `true` for a day that cannot be chosen, such as a holiday. */
  readonly unavailable = input<(date: string) => boolean>();
  /** Language and region, such as `ar-SA`. The nearest `lang` attribute if not given. */
  readonly locale = input<string>();
  readonly labels = input<Partial<RotorDateLabels>>({});

  private readonly opened = signal(false);
  readonly isOpen = this.opened.asReadonly();
  /** Today, written as this field expects it. Useful in a hint. */
  readonly example = computed(() => this.short(today()));

  /** @internal */
  readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  /** @internal */
  readonly panelId = `rotor-date-${++count}`;
  /** @internal */
  readonly value = signal<number | null>(null);
  /** @internal The day that the keyboard is on. Its month is the one shown. */
  readonly active = signal(0);
  /** @internal Focus should move to the active day. */
  readonly toDay = signal(false);
  /** @internal */
  readonly disabled = signal(false);
  /** @internal What the calendar opens next to. */
  opener: HTMLElement = this.element;

  private readonly pageLocale = signal('en');
  /** @internal */
  readonly language = computed(() => readLocale(this.locale() || this.pageLocale()));
  /** @internal */
  readonly words = computed<RotorDateLabels>(() => ({ ...(LABELS[this.language().language] ?? LABELS['en']!), ...this.labels() }));
  /** @internal */
  readonly limits = computed(() => {
    const range = RANGE[this.bothCalendars() ? 'hijri' : this.calendar()];
    return [Math.max(fromIso(this.min()) ?? -Infinity, range[0]), Math.min(fromIso(this.max()) ?? Infinity, range[1])] as const;
  });

  private readonly order = computed<DateOrder>(() => {
    const parts = formatter(this.language(), 'gregorian', { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(0);
    const first = parts.find(({ type }) => type === 'day' || type === 'month' || type === 'year')?.type;
    return first === 'year' ? 'ymd' : first === 'month' ? 'mdy' : 'dmy';
  });
  /** What the reader has typed, until it is a date and they leave the field. */
  private readonly typed = signal<string | null>(null);
  private readonly isUnreadable = signal(false);
  protected readonly text = computed(() => {
    const value = this.value();
    return this.typed() ?? (value === null ? '' : this.short(value));
  });

  private readonly renderer = inject(Renderer2);
  private readonly injector = inject(Injector);
  private readonly container = inject(ViewContainerRef);
  private emit: (value: string | null) => void = () => {};
  private touched: () => void = () => {};
  private revalidate: () => void = () => {};

  ngOnInit(): void {
    this.readPage();
    this.container.createComponent(RotorCalendarPanel, { injector: this.injector });
  }

  ngOnChanges(): void {
    this.revalidate();
  }

  /** Opens the calendar and moves focus into it. */
  open(opener: HTMLElement = this.element): void {
    if (this.isOpen() || this.disabled() || this.element.disabled || this.element.readOnly) return;
    this.readPage();
    this.opener = opener;
    this.go(this.value() ?? today());
    this.opened.set(true);
  }

  /** Closes the calendar and moves focus back to what opened it. */
  close(): void {
    if (!this.isOpen()) return;
    this.closed();
    this.opener.focus();
  }

  writeValue(value: unknown): void {
    this.value.set(fromIso(value));
    this.typed.set(null);
    this.isUnreadable.set(false);
  }

  registerOnChange(emit: (value: string | null) => void): void {
    this.emit = emit;
  }

  registerOnTouched(touched: () => void): void {
    this.touched = touched;
  }

  registerOnValidatorChange(revalidate: () => void): void {
    this.revalidate = revalidate;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
    this.renderer.setProperty(this.element, 'disabled', disabled);
    if (disabled) this.opened.set(false);
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const error = (reason: string, limit?: object): ValidationErrors => ({ rotorDate: { reason, ...limit } });
    if (this.isUnreadable()) return error('format');
    if (control.value === null || control.value === undefined || control.value === '') return null;
    const date = fromIso(control.value);
    if (date === null) return error('format');
    const [min, max] = [this.min(), this.max()];
    if (date < (fromIso(min) ?? -Infinity)) return error('min', { min });
    if (date > (fromIso(max) ?? Infinity)) return error('max', { max });
    return this.unavailable()?.(toIso(date)) ? error('unavailable') : null;
  }

  /** @internal */
  closed(): void {
    if (!this.isOpen()) return;
    this.opened.set(false);
    this.touched();
  }

  /** @internal */
  go(date: number, focus = true): void {
    const [min, max] = this.limits();
    this.active.set(Math.max(min, Math.min(date, max)));
    this.toDay.set(focus);
  }

  /** @internal */
  canChoose(date: number): boolean {
    const [min, max] = this.limits();
    return date >= min && date <= max && !this.unavailable()?.(toIso(date));
  }

  /** @internal */
  choose(date: number): void {
    if (!this.canChoose(date)) return this.go(date);
    this.typed.set(null);
    this.change(date, false);
    this.close();
  }

  /** @internal */
  long(date: number, calendar = this.calendar()): string {
    return formatter(this.language(), calendar, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date * 864e5);
  }

  /** @internal */
  digits(value: number, length = 1): string {
    return new Intl.NumberFormat(this.language(), { numberingSystem: this.language().numberingSystem ?? 'latn', useGrouping: false, minimumIntegerDigits: length } as Intl.NumberFormatOptions).format(value);
  }

  protected onInput(): void {
    const text = this.element.value;
    this.typed.set(text);
    const calendars: RotorCalendar[] = this.bothCalendars() ? ['gregorian', 'hijri'] : [this.calendar()];
    let found = parseTyped(stripInvisible(toLatinDigits(text)), this.order(), calendars);
    // With both calendars, a date has to exist in both.
    if (found && calendars.length > 1 && (found.date < RANGE.hijri[0] || found.date > RANGE.hijri[1])) found = null;
    if (found) this.calendar.set(found.calendar);
    this.change(found?.date ?? null, !found && !!text.trim());
  }

  protected onBlur(): void {
    if (!this.isUnreadable()) {
      this.typed.set(null);
      // Also when the tidy text is what Angular last wrote, which it would not write again.
      this.renderer.setProperty(this.element, 'value', this.text());
    }
    if (!this.isOpen()) this.touched();
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' || event.isComposing) return;
    event.preventDefault();
    this.open();
  }

  private change(date: number | null, isUnreadable: boolean): void {
    if (date === this.value() && isUnreadable === this.isUnreadable()) return;
    this.value.set(date);
    this.isUnreadable.set(isUnreadable);
    this.emit(date === null ? null : toIso(date));
  }

  /** The date in numbers, in the order of the locale. */
  private short(date: number): string {
    const { year, month, day } = toParts(date, this.calendar());
    const parts = { y: this.digits(year, 4), m: this.digits(month, 2), d: this.digits(day, 2) };
    return [...this.order()].map((part) => parts[part as 'y' | 'm' | 'd']).join('/');
  }

  private readPage(): void {
    this.pageLocale.set(this.element.closest('[lang]')?.getAttribute('lang') || 'en');
  }
}

/** Opens the calendar of a `rotorDate` input. */
@Directive({
  selector: 'button[rotorDateTrigger]',
  host: {
    'aria-haspopup': 'dialog',
    '[attr.aria-expanded]': 'date().isOpen()', '[attr.aria-controls]': 'date().panelId', '[attr.popovertarget]': 'date().panelId',
    '[attr.aria-label]': 'name()', '[disabled]': 'date().disabled()',
    '(click)': 'onClick($event)',
  },
})
export class RotorDateTrigger {
  readonly date = input.required<RotorDate>({ alias: 'rotorDateTrigger' });

  protected readonly name = computed(() => {
    const [date, value] = [this.date(), this.date().value()];
    return value === null ? date.words().open : `${date.words().open}: ${date.long(value)}`;
  });
  private readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  constructor() {
    plainButton(this.element);
  }

  protected onClick(event: MouseEvent): void {
    // The browser would open the calendar too, but without placing it first.
    event.preventDefault();
    if (this.date().isOpen()) this.date().close();
    else this.date().open(this.element);
  }
}

/** @internal The calendar of a `rotorDate` input. */
@Component({
  selector: 'rotor-calendar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'r-calendar', role: 'dialog', popover: 'auto', '[id]': 'date.panelId', '[attr.lang]': 'language()', '[attr.aria-label]': 'words().open',
    '(beforetoggle)': 'onToggle($event)', '(keydown)': 'onKey($event)', '(click)': 'onClick($event)',
  },
  // The date reads left to right, but sits on the side the page starts from. Page styles win.
  styles: `
    :where([data-rotor-date]) { text-align: left }
    :where(:dir(rtl) > [data-rotor-date]) { text-align: right }
    .rotor-calendar-news { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap }`,
  template: `
    @if (date.isOpen()) {
      <div class="r-calendar-bar">
        <button type="button" [attr.aria-label]="words().previous" [attr.aria-disabled]="!canMove(-1) || null" (click)="move(-1)"><span aria-hidden="true">‹</span></button>
        <select [attr.aria-label]="words().month" (change)="pickMonth($event)">
          @for (month of months(); track month.value) { <option [value]="month.value" [disabled]="month.disabled" [selected]="month.value === view().month">{{ month.name }}</option> }
        </select>
        <select [attr.aria-label]="words().year" (change)="pickYear($event)">
          @for (year of years(); track year) { <option [value]="year" [selected]="year === view().year">{{ date.digits(year) }}</option> }
        </select>
        <button type="button" [attr.aria-label]="words().next" [attr.aria-disabled]="!canMove(1) || null" (click)="move(1)"><span aria-hidden="true">›</span></button>
      </div>
      @if (date.bothCalendars()) {
        <div class="r-calendar-kinds" role="group" [attr.aria-label]="words().calendar">
          @for (kind of kinds; track kind) { <button type="button" [attr.aria-pressed]="date.calendar() === kind" (click)="pickCalendar(kind)">{{ words()[kind] }}</button> }
        </div>
      }
      <table role="grid" [attr.aria-label]="title()">
        <thead><tr>@for (day of weekdays(); track $index) { <th scope="col" [attr.aria-label]="day.long">{{ day.short }}</th> }</tr></thead>
        <tbody>
          @for (week of weeks(); track $index) {
            <tr>
              @for (day of week; track $index) {
                @if (day) {
                  <td [attr.aria-selected]="day.date === date.value()"><button type="button" [attr.data-day]="day.date" [attr.tabindex]="day.date === date.active() ? 0 : -1" [attr.aria-label]="day.label" [attr.aria-current]="day.date === now ? 'date' : null" [attr.aria-disabled]="day.disabled || null" [attr.data-other]="day.other" (click)="date.choose(day.date)"><span>{{ day.text }}</span></button></td>
                } @else { <td></td> }
              }
            </tr>
          }
        </tbody>
      </table>
      @if (date.bothCalendars()) { <p class="r-calendar-note">{{ date.long(date.active(), otherCalendar()) }}</p> }
      <span class="rotor-calendar-news" role="status">{{ title() }}</span>
    }`,
})
export class RotorCalendarPanel {
  protected readonly date = inject(RotorDate);
  protected readonly kinds: RotorCalendar[] = ['gregorian', 'hijri'];
  protected readonly words = this.date.words;
  protected readonly language = computed(() => this.date.language().toString());
  protected now = today();

  private readonly calendar = this.date.calendar;
  protected readonly otherCalendar = computed<RotorCalendar>(() => (this.calendar() === 'hijri' ? 'gregorian' : 'hijri'));
  /** First day of the month shown. */
  private readonly start = computed(() => monthStart(this.date.active(), this.calendar()));
  protected readonly view = computed(() => toParts(this.start(), this.calendar()));
  protected readonly title = computed(() => this.format(this.start(), { month: 'long', year: 'numeric' }));

  protected readonly months = computed(() => {
    const [min, max] = this.date.limits();
    return Array.from({ length: 12 }, (_, index) => {
      const first = fromParts({ year: this.view().year, month: index + 1, day: 1 }, this.calendar());
      // The first or last year of a calendar's range can start or end outside it.
      if (first === null) return { value: index + 1, name: this.date.digits(index + 1), disabled: true };
      return { value: index + 1, name: this.format(first, { month: 'long' }), disabled: first > max || first + monthLength(first, this.calendar()) - 1 < min };
    });
  });

  protected readonly years = computed(() => {
    const [min, max] = this.date.limits().map((date) => toParts(date, this.calendar()).year) as [number, number];
    const [year, thisYear] = [this.view().year, toParts(today(), this.calendar()).year];
    const from = Math.max(min, Math.min(year, thisYear - 120));
    const to = Math.min(max, Math.max(year, thisYear + 30));
    return Array.from({ length: Math.max(to - from + 1, 1) }, (_, index) => from + index);
  });

  private readonly firstWeekday = computed(() => {
    const locale = this.date.language() as Intl.Locale & { getWeekInfo?(): { firstDay: number }; weekInfo?: { firstDay: number } };
    // Counts Monday as 1 and Sunday as 7.
    const day = (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay;
    return day === undefined ? (['ar', 'fa', 'ps', 'ckb'].includes(locale.language) ? 6 : 0) : day % 7;
  });

  protected readonly weekdays = computed(() => Array.from({ length: 7 }, (_, index) => {
    // 4 January 1970 was a Sunday.
    const date = 3 + ((this.firstWeekday() + index) % 7);
    const name = (weekday: 'long' | 'short' | 'narrow'): string => this.format(date, { weekday });
    const [long, short, narrow] = [name('long'), name('short'), name('narrow')];
    // Urdu has no one-letter names, and browsers fall back to English ones.
    return { long, short: /[a-z]/i.test(narrow) && !/[a-z]/i.test(long) ? short : narrow };
  }));

  protected readonly weeks = computed(() => {
    const start = this.start();
    const blank = (weekday(start) - this.firstWeekday() + 7) % 7;
    const length = monthLength(start, this.calendar());
    const both = this.date.bothCalendars();
    // Always six rows, so the calendar does not change size between months.
    return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, column) => {
      const day = week * 7 + column - blank;
      if (day < 0 || day >= length) return null;
      const date = start + day;
      return {
        date, text: this.date.digits(day + 1), disabled: !this.date.canChoose(date),
        label: this.date.long(date) + (both ? ` (${this.date.long(date, this.otherCalendar())})` : ''),
        other: both ? this.date.digits(toParts(date, this.otherCalendar()).day) : null,
      };
    }));
  });

  private readonly panel = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const { date, panel } = this;
    const update = (): void => place(panel, date.element, {});
    let stop: (() => void) | null = null;
    inject(DestroyRef).onDestroy(() => stop?.());

    afterRenderEffect(() => {
      const active = date.active();
      this.title();
      if (!date.isOpen()) {
        stop?.();
        stop = null;
        if (panel.matches(':popover-open')) panel.hidePopover();
        return;
      }
      if (!stop) {
        this.now = today();
        panel.showPopover();
        stop = followPage(panel, update);
      }
      update();
      if (date.toDay()) panel.querySelector<HTMLElement>(`[data-day="${active}"]`)?.focus();
    });
  }

  protected canMove(months: -1 | 1): boolean {
    const [min, max] = this.date.limits();
    return months < 0 ? this.start() > min : this.start() + monthLength(this.start(), this.calendar()) <= max;
  }

  protected move(months: -1 | 1): void {
    if (this.canMove(months)) this.goMonths(months, false);
  }

  protected pickMonth(event: Event): void {
    this.goMonths(Number((event.target as HTMLSelectElement).value) - this.view().month, false);
  }

  protected pickYear(event: Event): void {
    this.goMonths((Number((event.target as HTMLSelectElement).value) - this.view().year) * 12, false);
  }

  protected pickCalendar(calendar: RotorCalendar): void {
    this.date.go(this.date.active(), false);
    this.calendar.set(calendar);
  }

  protected onClick(event: Event): void {
    // Safari does not focus a clicked button, which would leave the keyboard outside the calendar.
    if (this.date.isOpen()) (event.target as HTMLElement).closest('button')?.focus();
  }

  protected onToggle(event: Event): void {
    if ((event as ToggleEvent).newState === 'closed') this.date.closed();
  }

  protected onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (event.key === 'Escape') this.date.close();
    else if (event.key === 'Tab') this.nextPart(target, event.shiftKey);
    else if (!target.dataset['day'] || !this.moveDay(event)) return;
    event.preventDefault();
  }

  private moveDay(event: KeyboardEvent): boolean {
    if (event.ctrlKey || event.altKey || event.metaKey) return false;
    const active = this.date.active();
    const forward = getComputedStyle(this.panel).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const column = (weekday(active) - this.firstWeekday() + 7) % 7;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') this.date.go(active + (event.key === forward ? 1 : -1));
    else if (event.key === 'ArrowDown') this.date.go(active + 7);
    else if (event.key === 'ArrowUp') this.date.go(active - 7);
    else if (event.key === 'Home') this.date.go(active - column);
    else if (event.key === 'End') this.date.go(active + 6 - column);
    else if (event.key === 'PageUp') this.goMonths(event.shiftKey ? -12 : -1, true);
    else if (event.key === 'PageDown') this.goMonths(event.shiftKey ? 12 : 1, true);
    else return false;
    return true;
  }

  private goMonths(months: number, focus: boolean): void {
    this.date.go(addMonths(this.date.active(), months, this.calendar()), focus);
  }

  /** Keeps Tab inside the calendar, with one stop for all the days. */
  private nextPart(from: HTMLElement, back: boolean): void {
    const parts = [...this.panel.querySelectorAll<HTMLElement>('select, button:not([tabindex="-1"])')];
    parts.at((parts.indexOf(from) + (back ? -1 : 1)) % parts.length)?.focus();
  }

  private format(date: number, options: Intl.DateTimeFormatOptions): string {
    return formatter(this.date.language(), this.calendar(), options).format(date * 864e5);
  }
}
