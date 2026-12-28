# RotorUI

UI building blocks that work equally well in right-to-left and left-to-right pages. "Rotor"
reads the same in both directions, and so should your interface.

[Live demo](https://rotorui.github.io/rotorui/)

> Early beta: the API may still change.

| Package | What it does |
|---|---|
| [`@rotorui/inputs`](packages/inputs) | Phone, email, IBAN, amount and one-time-code inputs for any framework |
| [`@rotorui/angular`](packages/angular) | Angular directives for the same inputs, and for menus, dialogs, selects and tabs. From the next beta, also a Hijri and Gregorian date picker ([demo](https://rotorui.github.io/rotorui/angular/)) |
| [`rotorcss`](packages/css) | Small CSS framework for both directions ([demo](https://rotorui.github.io/rotorui/css/)) |

## Install

```sh
npm install @rotorui/inputs@beta
```

For Angular 22:

```sh
npm install @rotorui/angular@beta
```

For the CSS framework:

```sh
npm install rotorcss@beta
```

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
