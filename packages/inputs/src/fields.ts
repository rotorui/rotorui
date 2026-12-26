import { maskitoTransform, type MaskitoOptions } from '@maskito/core';
import { maskitoNumberOptionsGenerator } from '@maskito/kit';
import { stripInvisible, toLatinDigits } from './text.js';

export type FieldType = 'phone' | 'email' | 'iban' | 'amount' | 'otp';

export interface FieldOptions {
  type: FieldType;
  /** Amount: most digits allowed after the decimal point. Default 2. */
  decimals?: number;
  /** Amount: allow values below zero. Default false. */
  allowNegative?: boolean;
  /** One-time code: number of digits. Default 6. */
  length?: number;
}

interface Field {
  attributes: Readonly<Record<string, string>>;
  /** Tidies raw text before the mask sees it. */
  normalize(text: string): string;
  clean(text: string): string;
  valid(value: string, options: FieldOptions): boolean;
  mask?(options: FieldOptions): MaskitoOptions;
}

const latin = (text: string): string => toLatinDigits(stripInvisible(text));
const digits = (count: number): RegExp[] => Array.from({ length: count }, () => /\d/);

const IBAN_MASK = Array.from({ length: 34 }, (_, i) => {
  const slot = i < 2 ? /[A-Z]/ : i < 4 ? /\d/ : /[A-Z\d]/;
  return i > 0 && i % 4 === 0 ? [' ', slot] : [slot];
}).flat();

function hasValidChecksum(iban: string): boolean {
  let remainder = 0;
  for (const char of iban.slice(4) + iban.slice(0, 4)) {
    for (const digit of String(parseInt(char, 36))) remainder = (remainder * 10 + Number(digit)) % 97;
  }
  return remainder === 1;
}

const FIELDS: Record<FieldType, Field> = {
  phone: {
    attributes: { inputmode: 'tel', autocomplete: 'tel' },
    normalize: (text) => latin(text).replace(/\uff0b/g, '+'),
    clean: (text) => text.replace(/[^\d+]/g, '').replace(/^00/, '+'),
    valid: (value) => /^(\+[1-9]\d{6,14}|\d{5,15})$/.test(value),
    mask: () => ({
      mask: ({ value }) => (value.trimStart().startsWith('+') ? [/\+/, ...digits(15)] : digits(17)),
    }),
  },
  email: {
    attributes: { inputmode: 'email', autocomplete: 'email', autocapitalize: 'none', spellcheck: 'false' },
    normalize: stripInvisible,
    clean: (text) => text.trim(),
    valid: (value) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value),
  },
  iban: {
    attributes: { inputmode: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' },
    normalize: (text) => latin(text).toUpperCase(),
    clean: (text) => text.replace(/[^A-Z\d]/g, ''),
    valid: (value) => /^[A-Z]{2}\d{2}[A-Z\d]{11,30}$/.test(value) && hasValidChecksum(value),
    mask: () => ({ mask: IBAN_MASK }),
  },
  amount: {
    attributes: { inputmode: 'decimal', autocomplete: 'off' },
    normalize: (text) => latin(text).replace(/\u066b/g, '.').replace(/\u066c/g, ','),
    clean: (text) => {
      const [, sign = '', whole = '', fraction = ''] =
        /^([-\u2212]?)(\d*)\.?(\d*)/.exec(text.replace(/[,\s]/g, '')) ?? [];
      if (!whole && !fraction) return '';
      return (sign && '-') + (whole.replace(/^0+(?=\d)/, '') || '0') + (fraction && `.${fraction}`);
    },
    valid: (value, { allowNegative }) => (allowNegative ? /^-?\d+(\.\d+)?$/ : /^\d+(\.\d+)?$/).test(value),
    mask: ({ decimals = 2, allowNegative = false }) =>
      maskitoNumberOptionsGenerator({
        thousandSeparator: ',',
        decimalSeparator: '.',
        maximumFractionDigits: decimals,
        min: allowNegative ? -Infinity : 0,
        max: Infinity,
      }),
  },
  otp: {
    attributes: { inputmode: 'numeric', autocomplete: 'one-time-code' },
    normalize: latin,
    clean: (text) => text.replace(/\D/g, ''),
    valid: (value, { length = 6 }) => value.length === length && /^\d+$/.test(value),
    mask: ({ length = 6 }) => ({ mask: digits(length) }),
  },
};

export const attributesFor = (type: FieldType): Readonly<Record<string, string>> => FIELDS[type].attributes;

export function maskFor(options: FieldOptions): MaskitoOptions | null {
  const { mask, normalize } = FIELDS[options.type];
  if (!mask) return null;
  const base = mask(options);
  return {
    ...base,
    preprocessors: [
      ({ elementState, data }) => {
        const [from, to] = elementState.selection;
        const { value } = elementState;
        return {
          elementState: {
            value: normalize(value),
            selection: [normalize(value.slice(0, from)).length, normalize(value.slice(0, to)).length],
          },
          data: normalize(data),
        };
      },
      ...(base.preprocessors ?? []),
    ],
  };
}

/** Formats text the way the field displays it. */
export function formatValue(text: string, options: FieldOptions): string {
  const mask = maskFor(options);
  return mask ? maskitoTransform(text, mask) : FIELDS[options.type].normalize(text);
}

/** Returns the plain value to store or send, without separators or invisible characters. */
export function cleanValue(text: string, options: FieldOptions): string {
  const field = FIELDS[options.type];
  return field.clean(field.normalize(text));
}

/** Checks a clean value's structure. It cannot tell whether a number or account exists. */
export const isValidValue = (value: string, options: FieldOptions): boolean =>
  FIELDS[options.type].valid(value, options);
