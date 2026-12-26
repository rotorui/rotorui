# Project status

Updated 26 December 2026.

## Done

- `@rotorui/inputs` and `@rotorui/angular` 0.1.0-beta.0, built but not on npm yet.
- Public GitHub repo with automatic tests and a live demo.
- Demo page in Arabic, Urdu and English.
- 25 unit tests pass. Browser tests: Chrome 38 of 38; Firefox and WebKit 37 each, with the drop
  test skipped because it needs Chrome DevTools.
- GitHub files: CI, Pages deployment, issue templates, contribution and security guides.
- Packed packages checked in clean projects: plain TypeScript runs; Angular compiles strictly.

## Not checked yet

- Real Safari and real phones. WebKit on Windows is close to Safari, not identical.
- A real clipboard paste. A real drop, which Maskito handles in the same code, is tested.
- Native review of the Arabic and Urdu demo text.
- Angular server-side rendering.

## Next

1. Publish the beta to npm, with the owner's approval. The `rotorui` npm organisation exists; the
   owner's npm account needs two-factor authentication.
2. Connect the GitHub repo as npm's trusted publisher, so later releases need no stored token.
3. Start `rotorcss`, the CSS layer.

## Before a stable release

- Trademark search for "RotorUI".
