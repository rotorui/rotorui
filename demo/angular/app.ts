import { ChangeDetectionStrategy, Component, computed, effect, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RotorDialog, RotorMenu, RotorMenuItem, RotorMenuTrigger } from '@rotorui/angular';

const text = {
  ar: { title: 'قوائم ونوافذ للاتجاهين', lead: 'افتح قائمة بالفأرة أو بلوحة المفاتيح. تفتح القائمة الفرعية نحو نهاية السطر، ويتبعها سهم لوحة المفاتيح.', visits: 'المواعيد', dental: 'الأسنان', eyes: 'العيون', children: 'الأطفال', actions: 'الإجراءات', record: 'فتح السجل', move: 'تغيير الوقت', morning: 'الصباح', evening: 'المساء', join: 'دخول المكالمة', cancel: 'إلغاء الموعد', ask: 'إلغاء هذا الموعد؟', warn: 'سيُتاح الوقت لمريض آخر.', keep: 'إبقاء الموعد', cancelled: 'أُلغي الموعد', moved: 'تغيّر الوقت', language: 'اللغة' },
  ur: { title: 'دونوں سمتوں کے لیے مینو اور ڈائیلاگ', lead: 'ماؤس یا کی بورڈ سے مینو کھولیں۔ ذیلی مینو سطر کے آخر کی طرف کھلتا ہے، اور کی بورڈ کا تیر بھی اسی طرف چلتا ہے۔', visits: 'ملاقاتیں', dental: 'دانت', eyes: 'آنکھیں', children: 'بچے', actions: 'اختیارات', record: 'ریکارڈ کھولیں', move: 'وقت بدلیں', morning: 'صبح', evening: 'شام', join: 'کال میں شامل ہوں', cancel: 'ملاقات منسوخ کریں', ask: 'یہ ملاقات منسوخ کریں؟', warn: 'یہ وقت کسی اور مریض کو دے دیا جائے گا۔', keep: 'ملاقات برقرار رکھیں', cancelled: 'ملاقات منسوخ ہو گئی', moved: 'وقت بدل گیا', language: 'زبان' },
  en: { title: 'Menus and dialogs for both directions', lead: 'Open a menu with the mouse or the keyboard. The submenu opens towards the end of the line, and the arrow key follows it.', visits: 'Appointments', dental: 'Dental', eyes: 'Eyes', children: 'Children', actions: 'Actions', record: 'Open record', move: 'Change time', morning: 'Morning', evening: 'Evening', join: 'Join call', cancel: 'Cancel appointment', ask: 'Cancel this appointment?', warn: 'The time will be offered to another patient.', keep: 'Keep appointment', cancelled: 'Appointment cancelled', moved: 'Time changed', language: 'Language' },
};
type Lang = keyof typeof text;

@Component({
  selector: 'app-root',
  imports: [RotorDialog, RotorMenu, RotorMenuItem, RotorMenuTrigger],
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
      <section class="r-card">
        <h2>{{ t().visits }}</h2>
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
  readonly status = signal<'moved' | 'cancelled' | null>(null);

  constructor() {
    effect(() => {
      document.documentElement.lang = this.lang();
      document.documentElement.dir = this.lang() === 'en' ? 'ltr' : 'rtl';
    });
  }

  answer(result: string): void {
    if (result !== 'cancel') return;
    this.visits.update((visits) => visits.filter((visit) => visit.date !== this.chosen()));
    this.status.set('cancelled');
  }
}

void bootstrapApplication(App);
