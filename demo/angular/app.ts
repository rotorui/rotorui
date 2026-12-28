import { ChangeDetectionStrategy, Component, computed, effect, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { type RotorCalendar, type RotorOption, RotorDate, RotorDateTrigger, RotorDialog, RotorMenu, RotorMenuItem, RotorMenuTrigger, RotorSelect, RotorTab, RotorTabList, RotorTabPanel, RotorTabs } from '@rotorui/angular';

const text = {
  ar: { title: 'مكوّنات تفاعلية للاتجاهين', lead: 'افتح قائمة بالفأرة أو بلوحة المفاتيح. تفتح القائمة الفرعية نحو نهاية السطر، ويتبعها سهم لوحة المفاتيح.', visits: 'المواعيد', dental: 'الأسنان', eyes: 'العيون', children: 'الأطفال', actions: 'الإجراءات', record: 'فتح السجل', move: 'تغيير الوقت', morning: 'الصباح', evening: 'المساء', join: 'دخول المكالمة', cancel: 'إلغاء الموعد', ask: 'إلغاء هذا الموعد؟', warn: 'سيُتاح الوقت لمريض آخر.', keep: 'إبقاء الموعد', cancelled: 'أُلغي الموعد', moved: 'تغيّر الوقت', language: 'اللغة', book: 'حجز موعد', city: 'المدينة', cityHint: 'اكتب جزءًا من الاسم، بالهمزة أو من دونها.', cityError: 'اختر مدينة.', date: 'تاريخ الموعد', dateHint: 'اكتبه بالميلادي أو الهجري، مثل', dateError: 'اختر يومًا من الغد فصاعدًا، ما عدا الجمعة.', none: 'لا توجد نتائج', submit: 'احجز الموعد', booked: 'تم حجز الموعد' },
  ur: { title: 'دونوں سمتوں کے لیے انٹرایکٹو اجزا', lead: 'ماؤس یا کی بورڈ سے مینو کھولیں۔ ذیلی مینو سطر کے آخر کی طرف کھلتا ہے، اور کی بورڈ کا تیر بھی اسی طرف چلتا ہے۔', visits: 'ملاقاتیں', dental: 'دانت', eyes: 'آنکھیں', children: 'بچے', actions: 'اختیارات', record: 'ریکارڈ کھولیں', move: 'وقت بدلیں', morning: 'صبح', evening: 'شام', join: 'کال میں شامل ہوں', cancel: 'ملاقات منسوخ کریں', ask: 'یہ ملاقات منسوخ کریں؟', warn: 'یہ وقت کسی اور مریض کو دے دیا جائے گا۔', keep: 'ملاقات برقرار رکھیں', cancelled: 'ملاقات منسوخ ہو گئی', moved: 'وقت بدل گیا', language: 'زبان', book: 'وقت لیں', city: 'شہر', cityHint: 'نام کا کوئی حصہ لکھیں۔', cityError: 'شہر منتخب کریں۔', date: 'ملاقات کی تاریخ', dateHint: 'عیسوی یا ہجری میں لکھیں، جیسے', dateError: 'کل یا اس کے بعد کا دن منتخب کریں، جمعہ کے علاوہ۔', none: 'کوئی نتیجہ نہیں', submit: 'وقت محفوظ کریں', booked: 'وقت محفوظ ہو گیا' },
  en: { title: 'Menus, selects, tabs and dialogs for both directions', lead: 'Open a menu with the mouse or the keyboard. The submenu opens towards the end of the line, and the arrow key follows it.', visits: 'Appointments', dental: 'Dental', eyes: 'Eyes', children: 'Children', actions: 'Actions', record: 'Open record', move: 'Change time', morning: 'Morning', evening: 'Evening', join: 'Join call', cancel: 'Cancel appointment', ask: 'Cancel this appointment?', warn: 'The time will be offered to another patient.', keep: 'Keep appointment', cancelled: 'Appointment cancelled', moved: 'Time changed', language: 'Language', book: 'Book a visit', city: 'City', cityHint: 'Type any part of the name.', cityError: 'Choose a city.', date: 'Date of visit', dateHint: 'Type it in Gregorian or Hijri, such as', dateError: 'Choose a day from tomorrow on, except Friday.', none: 'No results', submit: 'Book appointment', booked: 'Appointment booked' },
};
type Lang = keyof typeof text;

function nextDay(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + 1)).toISOString().slice(0, 10);
}

const cities: Record<'ar' | 'ur' | 'en', string>[] = [
  { ar: 'الرياض', ur: 'ریاض', en: 'Riyadh' },
  { ar: 'جدة', ur: 'جدہ', en: 'Jeddah' },
  { ar: 'مكة المكرمة', ur: 'مکہ مکرمہ', en: 'Makkah' },
  { ar: 'المدينة المنورة', ur: 'مدینہ منورہ', en: 'Madinah' },
  { ar: 'الدمام', ur: 'دمام', en: 'Dammam' },
  { ar: 'أبها', ur: 'ابہا', en: 'Abha' },
  { ar: 'الأحساء', ur: 'الاحساء', en: 'Al Ahsa' },
  { ar: 'دبي', ur: 'دبئی', en: 'Dubai' },
  { ar: 'أبوظبي', ur: 'ابوظہبی', en: 'Abu Dhabi' },
  { ar: 'القاهرة', ur: 'قاہرہ', en: 'Cairo' },
  { ar: 'الإسكندرية', ur: 'اسکندریہ', en: 'Alexandria' },
  { ar: 'كراتشي', ur: 'کراچی', en: 'Karachi' },
  { ar: 'لاهور', ur: 'لاہور', en: 'Lahore' },
  { ar: 'إسلام آباد', ur: 'اسلام آباد', en: 'Islamabad' },
  { ar: 'بيشاور', ur: 'پشاور', en: 'Peshawar' },
];

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, RotorDate, RotorDateTrigger, RotorDialog, RotorMenu, RotorMenuItem, RotorMenuTrigger, RotorSelect, RotorTab, RotorTabList, RotorTabPanel, RotorTabs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <div class="r-container r-row">
        <span class="brand r-ltr">RotorUI Angular</span>
        <a href="../" class="r-ltr">Inputs</a>
        <a href="../css/" class="r-ltr">RotorCSS</a>
        <div class="r-row r-gap-s r-push" role="group" [attr.aria-label]="t().language">
          @for (item of languages; track item.code) {
            <button type="button" class="r-btn" [lang]="item.code" [attr.data-lang]="item.code" [attr.aria-pressed]="lang() === item.code" (click)="lang.set(item.code)">{{ item.name }}</button>
          }
        </div>
      </div>
    </header>
    <main class="r-container r-stack r-gap-xl">
      <div class="r-stack">
        <h1>{{ t().title }}</h1>
        <p class="lead r-soft r-large">{{ t().lead }}</p>
      </div>
      <section class="r-card r-stack" rotorTabs>
        <div rotorTabList class="r-tabs" [attr.aria-label]="t().visits">
          <button rotorTab="visits">{{ t().visits }}</button>
          <button rotorTab="book">{{ t().book }}</button>
        </div>
        <div rotorTabPanel="visits">
        @for (visit of visits(); track visit.date) {
          <div class="visit r-row">
            <div>
              <strong>{{ t()[visit.clinic] }}</strong>
              <div class="r-soft"><span class="r-ltr">{{ visit.date }}</span></div>
            </div>
            <button class="r-btn r-push" [rotorMenuTrigger]="actions" [attr.aria-label]="t().actions + ': ' + t()[visit.clinic]">
              {{ t().actions }}
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
            </button>
            <div rotorMenu #actions="rotorMenu" placement="end" class="r-menu">
              <a rotorMenuItem href="#record">{{ t().record }}</a>
              <button rotorMenuItem [rotorMenuTrigger]="times">{{ t().move }}</button>
              <div rotorMenu #times="rotorMenu" class="r-menu">
                <button rotorMenuItem (click)="status.set('moved')">{{ t().morning }}</button>
                <button rotorMenuItem (click)="status.set('moved')">{{ t().evening }}</button>
              </div>
              <button rotorMenuItem disabled>{{ t().join }}</button>
              <hr>
              <button rotorMenuItem class="r-tone-danger" (click)="chosen.set(visit.date); confirm.show()">{{ t().cancel }}</button>
            </div>
          </div>
        }
        </div>
        <div rotorTabPanel="book"><form class="r-stack" (submit)="$event.preventDefault(); submit(cityInput, dateInput)">
          <div class="r-field">
            <label class="r-label" for="city">{{ t().city }}</label>
            <input #cityInput class="r-input" id="city" [rotorSelect]="cityOptions()" [formControl]="city" [emptyText]="t().none" [attr.aria-invalid]="cityBad()" aria-describedby="city-hint city-error">
            <p class="r-hint" id="city-hint">{{ t().cityHint }}</p>
            <p class="r-error" id="city-error">{{ cityBad() ? t().cityError : '' }}</p>
          </div>
          <div class="r-field">
            <label class="r-label" for="date">{{ t().date }}</label>
            <div class="r-date">
              <input #dateInput #day="rotorDate" class="r-input" id="date" rotorDate bothCalendars [(calendar)]="calendar" [min]="tomorrow" [unavailable]="isFriday" [locale]="locale()" [formControl]="date" [attr.aria-invalid]="dateBad()" aria-describedby="date-hint date-error">
              <button class="r-btn" [rotorDateTrigger]="day"></button>
            </div>
            <p class="r-hint" id="date-hint">{{ t().dateHint }} <span class="r-ltr">{{ day.example() }}</span></p>
            <p class="r-error" id="date-error">{{ dateBad() ? t().dateError : '' }}</p>
          </div>
          <div><button class="r-btn r-btn-primary">{{ t().submit }}</button></div>
        </form></div>
      </section>
      <div role="status">
        @if (status(); as key) { <p class="r-alert r-tone-success">{{ t()[key] }}</p> }
      </div>
    </main>
    <dialog rotorDialog #confirm="rotorDialog" class="r-dialog" (closed)="answer($event)">
      <form method="dialog" class="r-stack">
        <h2>{{ t().ask }}</h2>
        <p>{{ t().warn }}</p>
        <div class="r-row r-gap-s">
          <button class="r-btn" value="keep">{{ t().keep }}</button>
          <button class="r-btn r-btn-danger" value="cancel">{{ t().cancel }}</button>
        </div>
      </form>
    </dialog>`,
})
class App {
  readonly languages: { code: Lang; name: string }[] = [{ code: 'ar', name: 'العربية' }, { code: 'ur', name: 'اردو' }, { code: 'en', name: 'English' }];
  readonly lang = signal<Lang>('ar');
  readonly t = computed(() => text[this.lang()]);
  readonly visits = signal<{ clinic: 'dental' | 'eyes' | 'children'; date: string }[]>([
    { clinic: 'dental', date: '2027-01-03' }, { clinic: 'eyes', date: '2027-01-11' }, { clinic: 'children', date: '2027-01-19' },
  ]);
  readonly chosen = signal('');
  readonly status = signal<'moved' | 'cancelled' | 'booked' | null>(null);
  readonly city = new FormControl<string | null>(null, Validators.required);
  readonly cityBad = signal(false);
  readonly calendar = signal<RotorCalendar>('gregorian');
  readonly date = new FormControl<string | null>(null, Validators.required);
  readonly dateBad = signal(false);
  // Day before month in all three languages.
  readonly locale = computed(() => ({ ar: 'ar-SA', ur: 'ur-PK', en: 'en-GB' })[this.lang()]);
  readonly tomorrow = nextDay();
  readonly cityOptions = computed<RotorOption<string>[]>(() => cities.map((city) => ({ value: city.en, label: city[this.lang()] })));

  constructor() {
    effect(() => {
      document.documentElement.lang = this.lang();
      document.documentElement.dir = this.lang() === 'en' ? 'ltr' : 'rtl';
    });
  }

  isFriday(date: string): boolean {
    return new Date(date).getUTCDay() === 5;
  }

  submit(city: HTMLInputElement, date: HTMLInputElement): void {
    this.cityBad.set(this.city.invalid);
    this.dateBad.set(this.date.invalid);
    this.status.set(this.city.valid && this.date.valid ? 'booked' : null);
    if (this.city.invalid) city.focus();
    else if (this.date.invalid) date.focus();
  }

  answer(result: string): void {
    if (result !== 'cancel') return;
    this.visits.update((visits) => visits.filter((visit) => visit.date !== this.chosen()));
    this.status.set('cancelled');
  }
}

void bootstrapApplication(App);
