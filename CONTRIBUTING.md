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
