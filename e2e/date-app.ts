import '@angular/compiler';
import { ApplicationRef, Component, inject, provideZonelessChangeDetection, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { type RotorCalendar, RotorDate, RotorDateTrigger, RotorDialog } from '@rotorui/angular';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, RotorDate, RotorDateTrigger, RotorDialog],
  template: `
    <div class="r-field">
      <label for="day">Day</label>
      <div class="r-date">
        <input id="day" class="r-input" #day="rotorDate" rotorDate [bothCalendars]="both()" [(calendar)]="calendar" [min]="min()" [max]="max()" [unavailable]="unavailable()" [locale]="locale()" [formControl]="day$">
        <button id="open" class="r-btn" [rotorDateTrigger]="day"></button>
      </div>
      <span id="example">{{ day.example() }}</span>
    </div>
    <div lang="ar-SA"><input id="plain" rotorDate aria-label="Plain"></div>
    <button id="ask" (click)="dialog.show()">Ask</button>
    <dialog rotorDialog #dialog="rotorDialog" id="dialog" aria-label="Ask">
      <div class="r-date"><input id="inner" #inner="rotorDate" rotorDate aria-label="Inner"><button id="inner-open" [rotorDateTrigger]="inner">Open</button></div>
    </dialog>`,
})
class App {
  both = signal(false);
  calendar = signal<RotorCalendar>('gregorian');
  min = signal<string | null>(null);
  max = signal<string | null>(null);
  unavailable = signal<((date: string) => boolean) | undefined>(undefined);
  locale = signal<string | undefined>('en-GB');
  day$ = new FormControl<string | null>('2026-12-28', Validators.required);
  private readonly page = inject(ApplicationRef);
  update(): void {
    this.page.tick();
  }
  constructor() {
    Object.assign(window, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
