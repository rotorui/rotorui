import { booleanAttribute, computed, DestroyRef, Directive, ElementRef, inject, input, Renderer2, signal } from '@angular/core';

import { followPage, place } from './place.js';
import { plainButton } from './plain-button.js';
import { searchable } from './text.js';

const SEARCH_PAUSE = 700;
let count = 0;

/** A list of actions, opened by a button with `rotorMenuTrigger`. */
@Directive({
  selector: '[rotorMenu]',
  exportAs: 'rotorMenu',
  host: {
    role: 'menu', popover: 'auto', tabindex: '-1', '[id]': 'id()',
    '(beforetoggle)': 'onToggle($event)', '(keydown)': 'onKey($event)',
  },
})
export class RotorMenu {
  readonly id = input(`rotor-menu-${++count}`);
  /** The edge of the button that the menu lines up with. */
  readonly placement = input<'start' | 'end'>('start');

  /** @internal */
  readonly openedBy = signal<RotorMenuTrigger | null>(null);
  readonly isOpen = computed(() => !!this.openedBy());

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private search = '';
  private searchedAt = 0;
  private stopFollowing = (): void => {};

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopFollowing());
  }

  /** Closes the menu and moves focus back to its button. */
  close(): void {
    const trigger = this.openedBy();
    if (!trigger) return;
    this.element.hidePopover();
    trigger.element.focus();
  }

  /** @internal Closes this menu and every menu it belongs to. */
  closeAll(): void {
    const parent = this.openedBy()?.parent;
    if (parent) parent.closeAll();
    else this.close();
  }

  /** @internal */
  open(trigger: RotorMenuTrigger, focus: 'first' | 'last' | 'menu'): void {
    if (!this.element.matches(':popover-open')) this.element.showPopover();
    this.openedBy.set(trigger);
    if (!this.element.hasAttribute('aria-label')) {
      trigger.element.id ||= `rotor-menu-trigger-${++count}`;
      this.element.setAttribute('aria-labelledby', trigger.element.id);
    }
    this.search = '';
    this.element.scrollTop = 0;
    const update = (): void => place(this.element, trigger.element, { beside: !!trigger.parent, end: this.placement() === 'end' });
    update();
    this.stopFollowing();
    this.stopFollowing = followPage(this.element, update);
    const target = focus === 'menu' ? this.element : this.items().at(focus === 'first' ? 0 : -1);
    (target ?? this.element).focus({ preventScroll: focus === 'menu' });
  }

  /** @internal */
  isRtl(): boolean {
    return getComputedStyle(this.element).direction === 'rtl';
  }

  protected onToggle(event: Event): void {
    if ((event as ToggleEvent).newState !== 'closed') return;
    this.stopFollowing();
    this.openedBy.set(null);
  }

  protected onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (event.defaultPrevented || target.closest('[role=menu]') !== this.element) return;
    const items = this.items();
    const at = items.indexOf(target.closest<HTMLElement>('[role^=menuitem]')!);
    const backKey = this.isRtl() ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === 'Tab') return this.closeAll();
    if (event.key === 'ArrowDown') items[(at + 1) % items.length]?.focus();
    else if (event.key === 'ArrowUp') items.at(at < 0 ? -1 : at - 1)?.focus();
    else if (event.key === 'Home') items[0]?.focus();
    else if (event.key === 'End') items.at(-1)?.focus();
    else if (event.key === 'Escape' || (event.key === backKey && this.openedBy()?.parent)) this.close();
    else if (event.key === ' ' && target.tagName === 'A') target.click();
    else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) this.find(event, items, at);
    else return;
    event.preventDefault();
  }

  private find(event: KeyboardEvent, items: HTMLElement[], at: number): void {
    if (event.timeStamp - this.searchedAt > SEARCH_PAUSE) this.search = '';
    this.searchedAt = event.timeStamp;
    this.search += searchable(event.key);
    if (!this.search) return;
    // Repeating one letter moves through the items that start with it.
    const repeated = [...this.search].every((letter) => letter === this.search[0]);
    const text = repeated ? this.search[0]! : this.search;
    const from = repeated ? at + 1 : Math.max(at, 0);
    [...items.slice(from), ...items.slice(0, from)].find((item) => searchable(item.textContent ?? '').startsWith(text))?.focus();
  }

  private items(): HTMLElement[] {
    return [...this.element.querySelectorAll<HTMLElement>('[role^=menuitem]')].filter((item) => item.closest('[role=menu]') === this.element);
  }
}

/** Opens a menu. Add it to a `rotorMenuItem` button to open a submenu. */
@Directive({
  selector: 'button[rotorMenuTrigger]',
  host: {
    'aria-haspopup': 'menu',
    '[attr.aria-expanded]': 'menu().openedBy() === this',
    '[attr.aria-controls]': 'menu().id()',
    '[attr.popovertarget]': 'menu().id()',
    '(click)': 'onClick($event)', '(keydown)': 'onKey($event)',
  },
})
export class RotorMenuTrigger {
  readonly menu = input.required<RotorMenu>({ alias: 'rotorMenuTrigger' });
  /** @internal */
  readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  /** @internal */
  readonly parent = inject(RotorMenu, { optional: true });

  constructor() {
    plainButton(this.element);
  }

  protected onClick(event: MouseEvent): void {
    // The browser would open the menu too, but without placing it first.
    event.preventDefault();
    if (this.menu().openedBy() === this) this.menu().close();
    else this.menu().open(this, event.detail === 0 ? 'first' : 'menu');
  }

  protected onKey(event: KeyboardEvent): void {
    const open = this.parent ? [this.menu().isRtl() ? 'ArrowLeft' : 'ArrowRight'] : ['ArrowDown', 'ArrowUp'];
    if (!open.includes(event.key) || this.element.ariaDisabled === 'true') return;
    event.preventDefault();
    this.menu().open(this, event.key === 'ArrowUp' ? 'last' : 'first');
  }
}

/** One action or link in a menu. Choosing it closes the menu. */
@Directive({
  selector: '[rotorMenuItem]',
  host: { role: 'menuitem', tabindex: '-1', '[attr.aria-disabled]': 'disabled() || null', '[attr.disabled]': 'null' },
})
export class RotorMenuItem {
  /** Disabled items can still be reached with the keyboard, so screen readers can announce them. */
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const menu = inject(RotorMenu);
    const opensMenu = !!inject(RotorMenuTrigger, { self: true, optional: true });
    plainButton(element);
    // Runs before the page's own click handler: focus is back on the menu's button by then, so a
    // dialog opened by the handler returns focus there.
    const stop = inject(Renderer2).listen(element, 'click', (event: Event) => {
      if (this.disabled()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      } else if (!opensMenu) menu.closeAll();
    }, { capture: true });
    inject(DestroyRef).onDestroy(stop);
  }
}
