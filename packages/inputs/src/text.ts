const DIGITS = /[\u0660-\u0669\u06f0-\u06f9\uff10-\uff19]/g;
const INVISIBLE = /[\u061c\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g;

/** Converts Arabic, Persian/Urdu and full-width digits to 0-9. */
export const toLatinDigits = (text: string): string =>
  text.replace(DIGITS, (char) => String(char.charCodeAt(0) & 15));

/** Removes invisible direction marks and zero-width characters. */
export const stripInvisible = (text: string): string => text.replace(INVISIBLE, '');
