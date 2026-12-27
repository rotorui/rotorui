import { toLatinDigits } from '@rotorui/inputs';

// Letters that Arabic, Persian and Urdu keyboards type differently for the same word.
const SAME: Record<string, string> = { ی: 'ي', ى: 'ي', ک: 'ك', ة: 'ه', ہ: 'ه', ھ: 'ه', ە: 'ه', ۃ: 'ه' };

/** Text for comparing: lower case, without marks, accents, stretching or invisible characters. */
export function searchable(text: string): string {
  return toLatinDigits(text).normalize('NFKD').replace(/[\p{M}\p{Cf}ـ]/gu, '')
    .replace(/[یىکةہھەۃ]/g, (letter) => SAME[letter]!).replace(/\s+/g, ' ').trim().toLowerCase();
}
