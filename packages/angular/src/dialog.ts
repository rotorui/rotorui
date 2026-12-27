import { booleanAttribute, DestroyRef, Directive, ElementRef, inject, input, output, signal } from '@angular/core';

import { plainButton } from './plain-button.js';

let count = 0;
let locks = 0;
let unlock = (): void => {};

/** Stops the page scrolling. Keeps the space of its scrollbar, so nothing moves. */
function lockPage(): void {
  if (locks++) return;
  const { style, clientWidth } = document.documentElement;
  const { overflow, scrollbarGutter } = style;
  if (window.innerWidth > clientWidth) style.scrollbarGutter = 'stable';
  style.overflow = 'hidden';
  unlock = () => Object.assign(style, { overflow, scrollbarGutter });
}

/** A modal dialog. Its first heading names it, unless it has an `aria-label`. */
@Directive({
  selector: 'dialog[rotorDialog]',
  exportAs: 'rotorDialog',
  host: {
    '[attr.closedby]': "dismissible() ? null : 'none'",
    '(keydown.escape)': 'onCancel($event)', '(cancel)': 'onCancel($event)', '(close)': 'onClose()',
    '(pointerdown)': 'onPress($event)', '(click)': 'onClick($event)',
  },
})
export class RotorDialog {
  /** Whether Escape and a click outside close the dialog. */
  readonly dismissible = input(true, { transform: booleanAttribute });
  /** The value given to `close()` or of the button in a `<form method="dialog">`; empty if dismissed. */
  readonly closed = output<string>();
  private readonly openState = signal(false);
  readonly isOpen = this.openState.asReadonly();

  private readonly element = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private returnTo: HTMLElement | null = null;
  private pressedOutside = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.release());
  }

  /** Opens the dialog. Focus returns to `returnTo` afterwards, or to what had it before. */
  show(returnTo?: HTMLElement): void {
    if (this.element.open) return;
    this.returnTo = returnTo ?? (document.activeElement as HTMLElement | null);
    const heading = this.element.querySelector('h1, h2, h3, h4');
    if (heading && !this.element.hasAttribute('aria-label') && !this.element.hasAttribute('aria-labelledby')) {
      heading.id ||= `rotor-dialog-title-${++count}`;
      this.element.setAttribute('aria-labelledby', heading.id);
    }
    this.element.returnValue = '';
    this.element.showModal();
    this.openState.set(true);
    lockPage();
  }

  close(result = ''): void {
    this.element.close(result);
  }

  protected onCancel(event: Event): void {
    if (event.type === 'cancel' && event.target !== this.element) return;
    if (!this.dismissible()) event.preventDefault();
  }

  protected onClose(): void {
    this.release();
    this.closed.emit(this.element.returnValue);
  }

  protected onPress(event: PointerEvent): void {
    // With a menu open inside the dialog, a press outside closes only the menu.
    this.pressedOutside = this.isOutside(event) && !this.element.querySelector(':popover-open');
  }

  protected onClick(event: MouseEvent): void {
    // Both ends must be outside, so selecting text past the edge does not close the dialog.
    if (this.dismissible() && this.pressedOutside && this.isOutside(event)) this.close();
    this.pressedOutside = false;
  }

  private isOutside({ target, clientX, clientY }: MouseEvent): boolean {
    const { left, right, top, bottom } = this.element.getBoundingClientRect();
    return target === this.element && (clientX < left || clientX > right || clientY < top || clientY > bottom);
  }

  private release(): void {
    if (!this.isOpen()) return;
    this.openState.set(false);
    if (!--locks) unlock();
    // Safari does not focus a clicked button, and can leave focus inside the closed dialog.
    const focused = document.activeElement;
    if (!focused || focused === document.body || this.element.contains(focused)) this.returnTo?.focus();
    this.returnTo = null;
  }
}

/** Opens a dialog and gets focus back when it closes. */
@Directive({
  selector: 'button[rotorDialogTrigger]',
  host: { 'aria-haspopup': 'dialog', '(click)': 'dialog().show(element)' },
})
export class RotorDialogTrigger {
  readonly dialog = input.required<RotorDialog>({ alias: 'rotorDialogTrigger' });
  protected readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  constructor() {
    plainButton(this.element);
  }
}
