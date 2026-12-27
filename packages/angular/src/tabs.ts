import { computed, contentChildren, Directive, ElementRef, forwardRef, inject, input, model, type OnInit, signal } from '@angular/core';

import { plainButton } from './plain-button.js';

let count = 0;

/** Holds a row of tabs and their panels. */
@Directive({ selector: '[rotorTabs]', exportAs: 'rotorTabs' })
export class RotorTabs {
  /** The name of the open tab. The first tab is open if it is empty or unknown. */
  readonly selected = model<string>();

  private readonly id = `rotor-tabs-${++count}`;
  private readonly all = contentChildren<RotorTab>(forwardRef(() => RotorTab), { descendants: true });
  /** @internal */
  readonly current = computed(() => {
    const names = this.all().filter((tab) => tab.tabs === this && tab.isReady()).map((tab) => tab.name());
    const selected = this.selected();
    return selected !== undefined && names.includes(selected) ? selected : names[0];
  });

  /** @internal */
  idFor(part: 'tab' | 'panel', name: string): string {
    return `${this.id}-${part}-${encodeURIComponent(name)}`;
  }
}

/** The row around the tabs. Give it an `aria-label`. */
@Directive({ selector: '[rotorTabList]', host: { role: 'tablist', '(keydown)': 'onKey($event)' } })
export class RotorTabList {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const tabs = [...this.element.querySelectorAll<HTMLElement>('[role=tab]:not(:disabled)')];
    const at = tabs.indexOf((event.target as HTMLElement).closest<HTMLElement>('[role=tab]')!);
    if (at < 0) return;
    const forward = getComputedStyle(this.element).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    let next: HTMLElement | undefined;
    if (event.key === 'Home') next = tabs[0];
    else if (event.key === 'End') next = tabs.at(-1);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') next = tabs.at((at + (event.key === forward ? 1 : -1)) % tabs.length);
    if (!next) return;
    event.preventDefault();
    next.focus();
    next.click();
  }
}

/** A button that opens the panel with the same name. */
@Directive({
  selector: 'button[rotorTab]',
  host: {
    role: 'tab', '[id]': "tabs.idFor('tab', name())",
    '[attr.aria-controls]': "tabs.idFor('panel', name())", '[attr.aria-selected]': 'isOpen()', '[attr.tabindex]': 'isOpen() ? 0 : -1',
    '(click)': 'tabs.selected.set(name())',
  },
})
export class RotorTab implements OnInit {
  readonly name = input.required<string>({ alias: 'rotorTab' });
  /** @internal */
  readonly tabs = inject(RotorTabs);
  /** @internal In a loop, all tabs exist before the later ones have their name. */
  readonly isReady = signal(false);
  protected readonly isOpen = computed(() => this.tabs.current() === this.name());

  constructor() {
    plainButton(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
  }

  ngOnInit(): void {
    this.isReady.set(true);
  }
}

/** The content of one tab. */
@Directive({
  selector: '[rotorTabPanel]',
  host: {
    role: 'tabpanel', tabindex: '0', '[id]': "tabs.idFor('panel', name())",
    '[attr.aria-labelledby]': "tabs.idFor('tab', name())", '[hidden]': 'tabs.current() !== name()',
  },
})
export class RotorTabPanel {
  readonly name = input.required<string>({ alias: 'rotorTabPanel' });
  protected readonly tabs = inject(RotorTabs);
}
