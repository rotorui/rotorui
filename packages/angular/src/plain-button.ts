import { inject, Renderer2 } from '@angular/core';

/** Buttons submit the form around them unless they say otherwise. */
export function plainButton(element: HTMLElement): void {
  if (element.tagName === 'BUTTON' && !element.hasAttribute('type')) inject(Renderer2).setAttribute(element, 'type', 'button');
}
