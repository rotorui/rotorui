# Inputs package: v0.1 spec

Packages: `@rotorui/inputs` and `@rotorui/angular`. Status: built locally, not published.

## Problem

In Arabic, Urdu, Persian and Hebrew pages, fields holding left-to-right values break:

- `+966 50...` shows its `+` at the wrong end, and `@` and `/` jump while typing.
- Arabic (`٠-٩`) and Persian/Urdu (`۰-۹`) digits are rejected, or reach the server unconverted.
- The caret jumps when a value is reformatted.

## Evidence so far

- Maskito 5.7 and ngx-mask 22.3, tested in Chrome on 26 December 2026: both discard Arabic and
  Persian digits, leaving the field empty.
- Maskito handles them correctly once a small converter is added, so this package builds on it.
- `persian-number-input`: React only, numbers only.
- `ngxsmk-tel-input`: Angular only, phone only.

## Scope

| Field | Clean value | Notes |
|---|---|---|
| Phone | `+966501234567` | No grouping or per-country checks; both need country data |
| Email | `a@example.com` | Direction handling; no digit conversion |
| IBAN | `SA0380000000608010167519` | Groups of 4, mod-97 check |
| Amount | `1234.5` (string) | Grouping, `٫` and `٬` accepted, configurable decimals |
| One-time code | `123456` | Single input, fixed length, paste and autofill |

Packages:

1. Core: TypeScript, no framework, attaches to any `<input>`.
2. Angular: standalone directive that works with Angular forms.

Not in v0.1: React, country picker, date fields, visual styling, displaying values in
Arabic digits.

## Behaviour rules

1. The field's content is LTR; its alignment follows the surrounding page direction.
2. Typed, pasted and autofilled digits are converted to `0-9`.
3. The caret stays beside the same character after formatting.
4. The clean value never contains spaces, separators or invisible direction characters.
5. Input composition (IME) is never interrupted.
6. Never use `type="number"`. Set `inputmode` and `autocomplete` only if the page has not.
7. Detaching removes every listener and restores changed attributes.
8. Labels and error messages stay the page's responsibility; `aria-*` is not overwritten.

## API sketch

```ts
const field = attachInput(element, { type: 'iban' });
field.value;     // clean value
field.valid;     // boolean
field.setValue('SA03...');
field.destroy();
```

## Done means

- Unit tests for parsing, formatting and validation.
- Browser tests in Chromium, Firefox and WebKit for typing, paste, deletion, caret and undo,
  in LTR, RTL and nested-direction pages.
- No accessibility violations reported by axe on the demo page.
- Core is at most 10 KB gzipped, including Maskito, its only runtime dependency.
  (First planned as 5 KB with no dependencies; changed so we could reuse a proven mask engine.)
- The packed package installs and works in a clean plain-HTML project and an Angular project.

## Release

Code on GitHub, demo on GitHub Pages, packages on npm as a beta. Creating the public repo
and publishing each need the owner's explicit approval.
