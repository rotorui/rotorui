import '@angular/compiler';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { RotorDialog, RotorDialogTrigger, RotorMenu, RotorMenuItem, RotorMenuTrigger, RotorSelect, RotorTab, RotorTabList, RotorTabPanel, RotorTabs } from '@rotorui/angular';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, RotorSelect, RotorTab, RotorTabList, RotorTabPanel, RotorTabs, RotorDialog, RotorDialogTrigger, RotorMenu, RotorMenuItem, RotorMenuTrigger],
  template: `
    <button id="before">before</button>
    <button id="trigger" [rotorMenuTrigger]="menu">Actions</button>
    <button id="second" class="r-ltr" [rotorMenuTrigger]="menu">+966 50</button>
    <div rotorMenu #menu="rotorMenu" id="menu" class="r-menu r-stack" [placement]="placement()">
      <button rotorMenuItem id="edit" (click)="log('edit')">Edit</button>
      <button rotorMenuItem id="more" [rotorMenuTrigger]="sub">More</button>
      <div rotorMenu #sub="rotorMenu" id="sub" class="r-menu">
        <button rotorMenuItem id="copy" (click)="log('copy')">Copy</button>
        <button rotorMenuItem id="print" (click)="log('print')">Print</button>
      </div>
      <button rotorMenuItem id="off" disabled (click)="log('off')">Mute</button>
      <button rotorMenuItem id="arabic" (click)="log('arabic')">أرشيف</button>
      <a rotorMenuItem id="link" href="#link">آخر</a>
      <hr>
      <button rotorMenuItem id="ask" (click)="dialog.show()">Zap</button>
    </div>
    <button id="after">after</button>
    <button id="open" [rotorDialogTrigger]="dialog">Open</button>
    <button id="strict-open" [rotorDialogTrigger]="strict">Strict</button>
    @if (shown()) {
      <dialog rotorDialog #temporary="rotorDialog" id="temporary"><button id="remove" (click)="shown.set(false)">Remove</button></dialog>
      <button id="temporary-open" [rotorDialogTrigger]="temporary">Temporary</button>
    }
    <dialog rotorDialog #dialog="rotorDialog" id="dialog" class="r-dialog r-stack" (closed)="log('closed:' + $event)">
      <h2>Title</h2>
      <p id="words">Some words</p>
      <button id="inner-trigger" [rotorMenuTrigger]="inner">Inner</button>
      <div rotorMenu #inner="rotorMenu" id="inner" class="r-menu"><button rotorMenuItem id="inner-item">Item</button></div>
      <input id="inner-select" class="r-input" aria-label="Inner" [rotorSelect]="cities()">
      <form method="dialog"><button id="yes" value="yes">Yes</button></form>
    </dialog>
    <dialog rotorDialog #strict="rotorDialog" id="strict" class="r-dialog" aria-label="Strict" [dismissible]="false"><button id="done" (click)="strict.close('done')">Done</button></dialog>
    <form class="r-field" (submit)="$event.preventDefault(); log('submit')"><label for="city">City</label><input id="city" class="r-input" [rotorSelect]="cities()" [formControl]="city"></form>
    <div rotorTabs [(selected)]="tab">
      <div rotorTabList class="r-tabs" aria-label="Parts">
        @for (name of tabs(); track name) { <button rotorTab="{{ name }}" [disabled]="name === 'off'">{{ name }}</button> }
      </div>
      @for (name of tabs(); track name) { <div rotorTabPanel="{{ name }}" class="r-stack">Panel {{ name }}</div> }
    </div>`,
})
class App {
  placement = signal<'start' | 'end'>('start');
  shown = signal(true);
  city = new FormControl<number | null>(2);
  cities = signal(['Jeddah', 'Dammam', 'Off', 'الرياض', 'أبها', 'مكة المكرمة', 'کراچی', 'Zone ٥', ...Array.from({ length: 12 }, (_, index) => `Extra ${index}`)].map((label, index) => ({ value: index + 1, label, disabled: label === 'Off' })));
  tabs = signal(['one', 'off', 'two words', 'three']);
  tab = signal<string | undefined>(undefined);
  events: string[] = [];
  constructor() {
    Object.assign(window, { app: this });
  }
  log(event: string): void {
    this.events.push(event);
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
