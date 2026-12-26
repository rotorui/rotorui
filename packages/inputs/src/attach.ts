import { Maskito } from '@maskito/core';
import { attributesFor, cleanValue, formatValue, isValidValue, maskFor, type FieldOptions } from './fields.js';

export interface InputField {
  /** The plain value, without separators or invisible characters. */
  readonly value: string;
  readonly valid: boolean;
  /** Formats and shows a value. Does not dispatch an event. */
  setValue(value: string): void;
  /** Removes all behaviour and restores the attributes that were changed. */
  destroy(): void;
}

const MARKER = 'data-mizan-input';

// The value reads left to right, but sits on the side the surrounding page starts from.
// :where() keeps specificity at zero, so any page style wins.
const CSS = `:where([${MARKER}]){text-align:left}
:where(:dir(rtl)>[${MARKER}]){text-align:right}
:where([${MARKER}])::placeholder{unicode-bidi:plaintext}`;

const styledRoots = new WeakSet<Node>();

function addStyles(element: Element): void {
  const root = element.getRootNode();
  if (!('adoptedStyleSheets' in root) || styledRoots.has(root)) return;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  (root as Document | ShadowRoot).adoptedStyleSheets.push(sheet);
  styledRoots.add(root);
}

const MASKABLE = ['text', 'tel', 'search', 'url', 'password'];

export function attachInput(element: HTMLInputElement, options: FieldOptions): InputField {
  if (element.hasAttribute(MARKER)) throw new Error('MizanUI: this input is already attached.');
  if (!MASKABLE.includes(element.type) && !(options.type === 'email' && element.type === 'email')) {
    throw new Error(`MizanUI: type="${element.type}" does not work for ${options.type} fields. Use type="text".`);
  }

  const added: string[] = [];
  for (const [name, value] of Object.entries(attributesFor(options.type))) {
    if (element.hasAttribute(name)) continue;
    element.setAttribute(name, value);
    added.push(name);
  }
  const previousDir = element.getAttribute('dir');
  element.setAttribute('dir', 'ltr');
  element.setAttribute(MARKER, options.type);
  addStyles(element);

  const setValue = (value: string): void => {
    element.value = formatValue(value, options);
  };
  if (element.value) setValue(element.value);

  const mask = maskFor(options);
  const maskito = mask && new Maskito(element, mask);

  return {
    get value() {
      return cleanValue(element.value, options);
    },
    get valid() {
      return isValidValue(this.value, options);
    },
    setValue,
    destroy() {
      maskito?.destroy();
      for (const name of added) element.removeAttribute(name);
      element.removeAttribute(MARKER);
      if (previousDir === null) element.removeAttribute('dir');
      else element.setAttribute('dir', previousDir);
    },
  };
}
