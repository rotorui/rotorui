# Project status

Updated 28 December 2026.

## Done

- `@rotorui/inputs` and `@rotorui/angular` 0.1.0-beta.3, published on npm.
- Public GitHub repo with automatic tests and a live demo.
- Demo page in Arabic, Urdu and English.
- 30 unit tests pass. Browser tests: Chrome 87 of 87; Firefox and WebKit run the same tests
  except the drop test, which needs Chrome DevTools.
- GitHub files: CI, Pages deployment, issue templates, contribution and security guides.
- Packed packages checked in clean projects: plain TypeScript runs; Angular compiles strictly.
- Release workflow: a version tag sends every package to npm, where a maintainer approves them.
  First real run: 0.1.0-beta.1.
- `rotorcss` 0.1.0-beta.3, built with its own demo page and browser tests, published on npm.
- Angular menu and dialog, with a demo and tests in both directions.
- Angular select with search, and tabs, in the same demo.
- Angular date picker, Gregorian and Hijri, in the same demo. Not on npm yet. The Hijri calendar was the
  same in Node, Chrome, Firefox and WebKit for all 3,612 months from 1300 to 1600 AH.
- Manual phone test of the three demo pages with beta.2, 27 December 2026: no problems reported. The phone
  and browser were not recorded.
- Manual phone test of the select with the on-screen keyboard, 28 December 2026: Chrome on a Xiaomi Redmi
  Note, no problems reported.

## Not checked yet

- How RotorCSS looks in a Nastaliq font. The test computer has none installed.
- Real Safari on iPhone and Mac. WebKit in the tests is close to Safari, not identical.
- A real clipboard paste. A real drop, which Maskito handles in the same code, is tested.
- Native review of the Arabic and Urdu demo text.
- Angular server-side rendering in a full app. A one-off check rendered every directive without errors.
- Menus, dialogs, selects, tabs and dates with a real screen reader.
- The date picker on a real phone.

## Next

1. Release the date picker as 0.1.0-beta.4.
2. More interactive components, and React versions.

## Before a stable release

- Trademark search for "RotorUI".
