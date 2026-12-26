# Project status

Updated 26 December 2026.

## Done

- `@mizanui/inputs` and `@mizanui/angular` 0.1.0-beta.0, built locally.
- Demo page in Arabic, Urdu and English.
- 25 unit tests pass. Browser tests: Chrome 38 of 38; Firefox and WebKit 37 each, with the drop
  test skipped because it needs Chrome DevTools.
- GitHub files: CI, Pages deployment, issue templates, contribution and security guides. CI has
  not run yet.
- Packed packages checked in clean projects: plain TypeScript runs; Angular compiles strictly.

## Not checked yet

- Real Safari and real phones. WebKit on Windows is close to Safari, not identical.
- A real clipboard paste. A real drop, which Maskito handles in the same code, is tested.
- Native review of the Arabic and Urdu demo text.
- Angular server-side rendering.

## Next

1. Create the public repo and turn on GitHub Pages. Needs the owner's login.
2. Once CI passes, publish the beta to npm. Needs the owner's login and the `mizanui` organisation.
3. Start `@mizanui/css`.

## Before release

- Trademark search for "MizanUI".
- Create the `mizanui` organisation on npm and GitHub.
