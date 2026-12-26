import { describe, expect, it } from 'vitest';
import { cleanValue, formatValue, isValidValue, toLatinDigits, type FieldOptions } from './index.js';

const cases: [string, FieldOptions, string, string, string, boolean][] = [
  // name, options, raw, shown, clean, valid
  ['phone, Arabic digits', { type: 'phone' }, '+٩٦٦ ٥٠ ١٢٣ ٤٥٦٧', '+966501234567', '+966501234567', true],
  ['phone, Urdu digits', { type: 'phone' }, '۰۳۰۰۱۲۳۴۵۶۷', '03001234567', '03001234567', true],
  ['phone, punctuation', { type: 'phone' }, '+1 (555) 010-9999', '+15550109999', '+15550109999', true],
  ['phone, 00 prefix', { type: 'phone' }, '00966501234567', '00966501234567', '+966501234567', true],
  ['phone, invisible marks', { type: 'phone' }, '\u2066+966501234567\u2069', '+966501234567', '+966501234567', true],
  ['phone, too short', { type: 'phone' }, '+96', '+96', '+96', false],
  ['email keeps its characters', { type: 'email' }, '\u200fa.b@example.com ', 'a.b@example.com ', 'a.b@example.com', true],
  ['email keeps Arabic digits', { type: 'email' }, 'a١@example.com', 'a١@example.com', 'a١@example.com', true],
  ['email, no domain', { type: 'email' }, 'a@b', 'a@b', 'a@b', false],
  ['iban, lower case', { type: 'iban' }, 'sa0380000000608010167519', 'SA03 8000 0000 6080 1016 7519', 'SA0380000000608010167519', true],
  ['iban, Arabic digits', { type: 'iban' }, 'SA٠٣ ٨٠٠٠ ٠٠٠٠ ٦٠٨٠ ١٠١٦ ٧٥١٩', 'SA03 8000 0000 6080 1016 7519', 'SA0380000000608010167519', true],
  ['iban, letters inside', { type: 'iban' }, 'GB82WEST12345698765432', 'GB82 WEST 1234 5698 7654 32', 'GB82WEST12345698765432', true],
  ['iban, wrong checksum', { type: 'iban' }, 'SA0480000000608010167519', 'SA04 8000 0000 6080 1016 7519', 'SA0480000000608010167519', false],
  ['amount, Arabic separators', { type: 'amount' }, '١٬٢٣٤٬٥٦٧٫٨٩', '1,234,567.89', '1234567.89', true],
  ['amount, Persian digits', { type: 'amount' }, '۱۲۳۴۵', '12,345', '12345', true],
  ['amount, no decimals', { type: 'amount', decimals: 0 }, '1234', '1,234', '1234', true],
  ['amount, three decimals', { type: 'amount', decimals: 3 }, '1.2345', '1.234', '1.234', true],
  ['amount beyond safe integers', { type: 'amount' }, '12345678901234567890.12', '12,345,678,901,234,567,890.12', '12345678901234567890.12', true],
  ['otp, Arabic digits', { type: 'otp' }, '١٢٣٤٥٦', '123456', '123456', true],
  ['otp, extra digits', { type: 'otp', length: 4 }, '12 34 56', '1234', '1234', true],
  ['otp, incomplete', { type: 'otp' }, '123', '123', '123', false],
];

describe('fields', () => {
  it.each(cases)('%s', (_name, options, raw, shown, clean, valid) => {
    const text = formatValue(raw, options);
    expect(text).toBe(shown);
    expect(cleanValue(text, options)).toBe(clean);
    expect(isValidValue(clean, options)).toBe(valid);
    expect(formatValue(clean, options).length === 0).toBe(false);
  });

  it('formats every empty value as empty', () => {
    for (const type of ['phone', 'email', 'iban', 'amount', 'otp'] as const) {
      expect(cleanValue(formatValue('', { type }), { type })).toBe('');
      expect(isValidValue('', { type })).toBe(false);
    }
  });

  it('handles negative amounts only when allowed', () => {
    const negative: FieldOptions = { type: 'amount', allowNegative: true };
    expect(cleanValue(formatValue('-1234.5', negative), negative)).toBe('-1234.5');
    expect(cleanValue(formatValue('-5', { type: 'amount' }), { type: 'amount' })).toBe('5');
  });

  it('tidies partial amounts', () => {
    expect(cleanValue('12.', { type: 'amount' })).toBe('12');
    expect(cleanValue('.5', { type: 'amount' })).toBe('0.5');
    expect(cleanValue('.', { type: 'amount' })).toBe('');
  });

  it('converts each supported digit set', () => {
    expect(toLatinDigits('٠١٢٣٤٥٦٧٨٩ ۰۱۲۳۴۵۶۷۸۹ ０９')).toBe('0123456789 0123456789 09');
  });
});
