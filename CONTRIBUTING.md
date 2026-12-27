# Contributing

Bug reports from people who use Arabic, Urdu, Persian or Hebrew every day are especially useful.

1. For anything bigger than a small fix, open an issue first.
2. Install with `npm install`, then run `npm run build`.
3. Add a test. Behaviour in the browser belongs in `e2e/`, in both directions.
4. Run `npm run typecheck`, `npm test` and `npm run test:browser`.

Browser tests use Chrome by default. Set `ALL_BROWSERS=1` to include Firefox and WebKit,
after `npx playwright install firefox webkit`.

Be respectful and assume good intent. Maintainers may remove abusive comments.
Contributions are released under the MIT licence.

## Releasing (maintainers)

All packages share one version.

1. Run `node scripts/version.mjs 0.2.0`, then `npm install`, and update `CHANGELOG.md`.
2. Commit, and wait for CI to pass.
3. Push the tag: `git tag v0.2.0`, then `git push origin v0.2.0`.
4. GitHub tests the packages and holds them on npm. Approve `@rotorui/inputs` first, then
   `@rotorui/angular` and `rotorcss`, with two-factor authentication.
5. Publish the draft release on GitHub.
