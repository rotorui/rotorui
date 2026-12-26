# MizanUI

UI building blocks that work equally well in right-to-left and left-to-right pages. *Mizan*
(ميزان) means balance.

[Live demo](https://mizanui.github.io/mizanui/)

> Early beta. Not on npm yet.

| Package | What it does |
|---|---|
| [`@mizanui/inputs`](packages/inputs) | Phone, email, IBAN, amount and one-time-code inputs for any framework |
| [`@mizanui/angular`](packages/angular) | Angular directive for the same inputs |

## Development

Needs Node 22 or later, and Chrome for the browser tests.

```sh
npm install
npm run build
npm test
npm run test:browser
npm run demo
```

`npm run demo` serves the demo at http://localhost:4173. Run the build first.

MIT licensed.
