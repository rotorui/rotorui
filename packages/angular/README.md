# @rotorui/angular

Angular menus, dialogs, selects, tabs and form inputs that work equally well in right-to-left and
left-to-right pages. Needs Angular 22. [Demo](https://rotorui.github.io/rotorui/angular/)

```sh
npm install @rotorui/angular@beta
```

## Inputs

Phone, email, IBAN, amount and one-time-code fields, using
[`@rotorui/inputs`](https://www.npmjs.com/package/@rotorui/inputs).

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

## Menu

Import `RotorMenu`, `RotorMenuTrigger` and `RotorMenuItem`.

```html
<button class="r-btn" [rotorMenuTrigger]="actions">Actions</button>
<div rotorMenu #actions="rotorMenu" class="r-menu">
  <button rotorMenuItem (click)="edit()">Edit</button>
  <button rotorMenuItem [rotorMenuTrigger]="share">Share</button>
  <div rotorMenu #share="rotorMenu" class="r-menu">
    <button rotorMenuItem (click)="copy()">Copy link</button>
  </div>
  <button rotorMenuItem [disabled]="!canDelete" (click)="remove()">Delete</button>
</div>
```

- Put a submenu inside the menu it belongs to.
- `placement="end"` lines the menu up with the end of its button.
- The menu follows the direction of the page around it, and so do the arrow keys for submenus.
- Typing finds an item. Arabic letters match with or without marks such as hamza.
- Disabled items can be reached with the keyboard but not chosen.

## Dialog

Import `RotorDialog` and `RotorDialogTrigger`.

```html
<button class="r-btn" [rotorDialogTrigger]="confirm">Delete</button>
<dialog rotorDialog #confirm="rotorDialog" class="r-dialog" (closed)="answer($event)">
  <form method="dialog" class="r-stack">
    <h2>Delete this file?</h2>
    <button class="r-btn" value="no">Keep it</button>
    <button class="r-btn r-btn-danger" value="yes">Delete</button>
  </form>
</dialog>
```

- `closed` gives the `value` of the chosen button, or empty text if the dialog was dismissed.
- From code, use `confirm.show()` and `confirm.close('yes')`.
- The first heading names the dialog for screen readers. Without a heading, add an `aria-label`.
- `[dismissible]="false"` ignores Escape and clicks outside.

## Select

Import `RotorSelect`. It turns a text input into a select with search.

```html
<div class="r-field">
  <label class="r-label" for="city">City</label>
  <input class="r-input" id="city" [rotorSelect]="cities" [formControl]="city" emptyText="No results">
</div>
```

```ts
cities: RotorOption<string>[] = [{ value: 'ruh', label: 'الرياض' }, { value: 'ahb', label: 'أبها' }];
city = new FormControl<string | null>('ruh');
```

- The control holds the `value` of the chosen option, or `null` if the field is cleared.
- `ابها` finds `أبها`, `رياض` finds `الرياض`, and Persian and Urdu letters match Arabic ones.
- Text that matches nothing goes back to the last choice when the reader leaves the field.
- Values are compared with `Object.is`, so use ids rather than new objects.
- All matches are added to the page. For thousands of options, search on your server instead.
- For a short list, prefer the browser's own `<select class="r-input">`, which suits phones better.

## Tabs

Import `RotorTabs`, `RotorTabList`, `RotorTab` and `RotorTabPanel`.

```html
<div rotorTabs [(selected)]="tab">
  <div rotorTabList class="r-tabs" aria-label="Account">
    <button rotorTab="profile">Profile</button>
    <button rotorTab="bills">Bills</button>
  </div>
  <div rotorTabPanel="profile">…</div>
  <div rotorTabPanel="bills">…</div>
</div>
```

`selected` is optional. Without it, the first tab is open.

The `r-` classes come from [`rotorcss`](https://www.npmjs.com/package/rotorcss). They are optional:
the directives work with your own styles. In a select list, the highlighted option has `data-active`. Menus, dialogs and selects need Chrome or Edge 114, Firefox 125,
or Safari 17, or later.

MIT licensed.
