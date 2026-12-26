import '@angular/compiler';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { MizInput } from '@mizanui/angular';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, MizInput],
  template: `<input id="iban" mizInput="iban" [formControl]="iban"><input id="amount" mizInput="amount" decimals="3" [formControl]="amount">`,
})
class App {
  iban = new FormControl('SA0380000000608010167519');
  amount = new FormControl<string | number | null>(1234.5);
  constructor() {
    Object.assign(window, { form: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
