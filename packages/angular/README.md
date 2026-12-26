# @rotorui/angular

Angular directive for [`@rotorui/inputs`](https://www.npmjs.com/package/@rotorui/inputs).
Needs Angular 22.

```sh
npm install @rotorui/angular@beta
```

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RotorInput } from '@rotorui/angular';

@Component({
  selector: 'app-payment',
  imports: [ReactiveFormsModule, RotorInput],
  template: `<input rotorInput="iban" [formControl]="iban">`,
})
export class Payment {
  iban = new FormControl('');
}
```

The control holds the clean value. Invalid values set the `rotorInput` error; empty values are
valid, so add `Validators.required` where needed.

Types: `phone`, `email`, `iban`, `amount`, `otp`. Options: `decimals`, `allowNegative`,
`codeLength`.

MIT licensed.
