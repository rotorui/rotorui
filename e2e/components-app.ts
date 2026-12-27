import '@angular/compiler';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RotorDialog, RotorDialogTrigger, RotorMenu, RotorMenuItem, RotorMenuTrigger } from '@rotorui/angular';

@Component({
  selector: 'app-root',
  imports: [RotorDialog, RotorDialogTrigger, RotorMenu, RotorMenuItem, RotorMenuTrigger],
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
      <form method="dialog"><button id="yes" value="yes">Yes</button></form>
    </dialog>
    <dialog rotorDialog #strict="rotorDialog" id="strict" class="r-dialog" aria-label="Strict" [dismissible]="false"><button id="done" (click)="strict.close('done')">Done</button></dialog>`,
})
class App {
  placement = signal<'start' | 'end'>('start');
  shown = signal(true);
  events: string[] = [];
  constructor() {
    Object.assign(window, { app: this });
  }
  log(event: string): void {
    this.events.push(event);
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
