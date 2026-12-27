# Project status

Updated 27 December 2026.

## Done

- `@rotorui/inputs` and `@rotorui/angular` 0.1.0-beta.0, published on npm.
- Public GitHub repo with automatic tests and a live demo.
- Demo page in Arabic, Urdu and English.
- 25 unit tests pass. Browser tests: Chrome 38 of 38; Firefox and WebKit 37 each, with the drop
  test skipped because it needs Chrome DevTools.
- GitHub files: CI, Pages deployment, issue templates, contribution and security guides.
- Packed packages checked in clean projects: plain TypeScript runs; Angular compiles strictly.
- Release workflow: a version tag sends every package to npm, where a maintainer approves them.
- `rotorcss` 0.1.0-beta.0, built with its own demo page and browser tests, published on npm.

## Not checked yet

- How RotorCSS looks in a Nastaliq font. The test computer has none installed.
- The release workflow end to end. The next version will be its first real run.
- Real Safari and real phones. WebKit on Windows is close to Safari, not identical.
- A real clipboard paste. A real drop, which Maskito handles in the same code, is tested.
- Native review of the Arabic and Urdu demo text.
- Angular server-side rendering.

## Next

1. Connect `rotorcss` to GitHub on npm, so the release workflow can submit it.
2. Release the new styles (alerts, badges, tables, navigation) as 0.1.0-beta.1.
3. Interactive components, Angular first.

## Before a stable release

- Trademark search for "RotorUI".
