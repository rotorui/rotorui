# @mizanui/angular

Angular directive for [`@mizanui/inputs`](https://www.npmjs.com/package/@mizanui/inputs).
Needs Angular 22.

```sh
npm install @mizanui/angular@beta
```

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MizInput } from '@mizanui/angular';

@Component({
  selector: 'app-payment',
  imports: [ReactiveFormsModule, MizInput],
  template: `<input mizInput="iban" [formControl]="iban">`,
})
export class Payment {
  iban = new FormControl('');
}
```

The control holds the clean value. Invalid values set the `mizInput` error; empty values are
valid, so add `Validators.required` where needed.

Types: `phone`, `email`, `iban`, `amount`, `otp`. Options: `decimals`, `allowNegative`,
`codeLength`.

MIT licensed.
