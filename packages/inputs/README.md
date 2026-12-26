# @rotorui/inputs

Phone, email, IBAN, amount and one-time-code inputs that work in right-to-left and
left-to-right pages. Works with any framework, or none.

- Accepts Arabic (`٠-٩`), Persian/Urdu (`۰-۹`) and Latin digits, typed or pasted.
- Keeps `+`, `@` and separators in order inside RTL pages.
- Gives you a clean value to store, such as `+966501234567`.
- About 9 KB gzipped, including [Maskito](https://maskito.dev), which handles the masking.

```sh
npm install @rotorui/inputs@beta
```

```js
import { attachInput } from '@rotorui/inputs';

const input = document.querySelector('#iban');
const field = attachInput(input, { type: 'iban' });

input.addEventListener('input', () => {
  console.log(field.value, field.valid);
});
```

| Type | Shown | `field.value` | Options |
|---|---|---|---|
| `phone` | `+966501234567` | `+966501234567` | |
| `email` | `name@example.com` | `name@example.com` | |
| `iban` | `SA03 8000 0000 ...` | `SA0380000000...` | |
| `amount` | `1,234.5` | `1234.5` (string) | `decimals` (2), `allowNegative` (false) |
| `otp` | `123456` | `123456` | `length` (6) |

`field.setValue(value)` shows a new value, and `field.destroy()` restores the input.
`cleanValue`, `formatValue` and `isValidValue` are also exported and work without a browser.

## Good to know

- Use `type="text"` or `type="tel"`. `type="number"` is refused because browsers reject
  Arabic digits there. Email fields may use `type="email"`.
- `valid` checks structure only. Phone numbers are not checked per country, and IBANs are
  checked by checksum, not by each country's length.
- Values are always displayed with Latin digits.
- Needs a browser with `:dir()` and constructable stylesheets (2023 or later).

MIT licensed. Maskito is licensed under Apache-2.0.
