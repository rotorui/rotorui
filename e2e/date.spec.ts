import { expect, test, type Page } from '@playwright/test';

const load = async (page: Page, dir = 'ltr') => {
  // A fixed "today": Monday 28 December 2026, 19 Rajab 1448.
  await page.clock.setFixedTime('2026-12-28T10:00:00');
  await page.route('**/fixture', (route) => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html lang="en" dir="${dir}"><head><meta charset="utf-8"><link rel="stylesheet" href="/dist/rotor.min.css"><style>body{padding:40px 300px 600px}</style></head><body><app-root></app-root></body></html>`,
  }));
  await page.goto('/fixture');
  await page.addScriptTag({ path: 'test-results/date-app.js' });
  await expect(page.locator('#open')).toBeVisible();
};
const set = (page: Page, values: Record<string, unknown>) => page.evaluate((all) => {
  for (const [name, value] of Object.entries(all)) (window as any).app[name].set(value);
  (window as any).app.update();
}, values);
const value = (page: Page) => page.evaluate(() => (window as any).app.day$.value);
const reason = (page: Page) => page.evaluate(() => (window as any).app.day$.errors?.rotorDate?.reason ?? null);
const box = (page: Page, selector: string) => page.locator(selector).evaluate((node) => {
  const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
  return { left, right, top, bottom, width, height };
});
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1);
const panel = 'rotor-calendar:popover-open';
const focused = (page: Page) => page.evaluate(() => {
  const day = (document.activeElement as HTMLElement | null)?.dataset['day'];
  return day ? new Date(Number(day) * 864e5).toISOString().slice(0, 10) : document.activeElement?.id || document.activeElement?.tagName;
});

for (const dir of ['ltr', 'rtl']) {
  const rtl = dir === 'rtl';
  test(`calendar lines up and follows the arrow keys in ${dir}`, async ({ page }) => {
    await load(page, dir);
    const field = page.locator('#day');
    await expect(field).toHaveValue('28/12/2026');
    expect(await field.evaluate((node) => [getComputedStyle(node).direction, getComputedStyle(node).textAlign])).toEqual(['ltr', rtl ? 'right' : 'left']);
    await page.locator('#open').click();
    await expect(page.locator(panel)).toBeVisible();
    await expect.poll(() => focused(page)).toBe('2026-12-28');
    const [input, calendar] = [await box(page, '#day'), await box(page, panel)];
    near(calendar.top, input.bottom + 4);
    near(rtl ? calendar.right : calendar.left, rtl ? input.right : input.left);
    // The first weekday is on the side where lines start.
    const heads = page.locator(`${panel} th`);
    await expect(heads.first()).toHaveAttribute('aria-label', 'Monday');
    expect((await heads.first().boundingBox())!.x < (await heads.last().boundingBox())!.x).toBe(!rtl);

    const [forward, back] = rtl ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    for (const [key, day] of [
      [forward, '2026-12-29'], [back, '2026-12-28'], ['ArrowUp', '2026-12-21'], ['ArrowDown', '2026-12-28'], ['End', '2027-01-03'],
      ['Home', '2026-12-28'], [back, '2026-12-27'], ['PageDown', '2027-01-27'], ['PageUp', '2026-12-27'], ['Shift+PageUp', '2025-12-27'],
      ['Shift+PageDown', '2026-12-27'], ['ArrowDown', '2027-01-03'],
    ]) {
      await page.keyboard.press(key!);
      await expect.poll(() => focused(page), key).toBe(day);
    }
    await expect(page.getByRole('grid', { name: 'January 2027' })).toBeVisible();
    await expect(page.locator(`${panel} [data-day][tabindex="0"]`)).toHaveCount(1);
    near((await box(page, panel)).height, calendar.height);
    await page.keyboard.press('Enter');
    await expect(page.locator(panel)).toHaveCount(0);
    await expect(page.locator('#open')).toBeFocused();
    await expect(field).toHaveValue('03/01/2027');
    expect(await value(page)).toBe('2027-01-03');
    await expect(page.locator('#open')).toHaveAttribute('aria-label', /^Choose a date: Sunday.* 3 January 2027$/);
  });
}

test('typing a date', async ({ page }) => {
  await load(page);
  const field = page.locator('#day');
  const type = async (text: string, expected: string | null, shown = text, problem = expected ? null : 'format') => {
    await field.fill(text);
    await expect.poll(() => value(page), text).toBe(expected);
    expect(await reason(page), text).toBe(problem);
    await field.blur();
    await expect(field).toHaveValue(shown);
  };
  await type('3-1-2027', '2027-01-03', '03/01/2027');
  // The same day again, without separators: the text is still tidied.
  await type('03012027', '2027-01-03', '03/01/2027');
  // Also when the page has no time to redraw in between.
  await field.evaluate((node: HTMLInputElement) => {
    node.focus();
    node.value = '03012027';
    node.dispatchEvent(new Event('input', { bubbles: true }));
    node.blur();
  });
  await expect(field).toHaveValue('03/01/2027');
  await type('٠٤/٠١/٢٠٢٧', '2027-01-04', '04/01/2027');
  await type('2027-01-05', '2027-01-05', '05/01/2027');
  await type('31/02/2027', null);
  await type('19/07/1448', null);
  await type('', null, '', null);
  expect(await page.evaluate(() => (window as any).app.day$.errors)).toEqual({ required: true });

  await set(page, { locale: 'en-US' });
  await type('01/05/2027', '2027-01-05');
  await set(page, { calendar: 'hijri', locale: 'en-GB' });
  await expect(field).toHaveValue('27/07/1448');
  await type('28/12/2026', null);
  await type('1/9/1448', '2027-02-08', '01/09/1448');
});

test('both calendars in one field', async ({ page }) => {
  await load(page);
  await set(page, { both: true });
  const field = page.locator('#day');
  const calendar = () => page.evaluate(() => (window as any).app.calendar());
  await field.fill('19/7/1448');
  await expect.poll(calendar).toBe('hijri');
  expect(await value(page)).toBe('2026-12-28');
  await field.blur();
  await expect(field).toHaveValue('19/07/1448');
  await expect(page.locator('#example')).toHaveText('19/07/1448');

  await page.locator('#open').click();
  await expect(page.getByRole('grid', { name: 'Rajab 1448' })).toBeVisible();
  const day = page.locator(`${panel} [aria-selected=true] button`);
  await expect(day).toHaveText('19');
  await expect(day).toHaveAttribute('data-other', '28');
  await expect(day).toHaveAttribute('aria-label', /Rajab 1448.*28 December 2026/);
  await expect(day).toHaveAttribute('aria-current', 'date');
  await expect(page.locator('.r-calendar-note')).toHaveText(/28 December 2026/);
  const kind = page.getByRole('button', { name: 'Gregorian' });
  await kind.click();
  await expect(page.getByRole('grid', { name: 'December 2026' })).toBeVisible();
  await expect(kind).toHaveAttribute('aria-pressed', 'true');
  await expect(kind).toBeFocused();
  await expect(field).toHaveValue('28/12/2026');
  expect(await value(page)).toBe('2026-12-28');
  await page.keyboard.press('Escape');

  await field.fill('28/12/1800');
  await expect.poll(() => reason(page)).toBe('format');
  await field.fill('1/1/1601');
  await expect.poll(() => reason(page)).toBe('format');
});

test('days that cannot be chosen', async ({ page }) => {
  await load(page);
  await set(page, { min: '2026-12-10', max: '2027-01-20' });
  await page.evaluate(() => (window as any).app.unavailable.set((date: string) => date === '2026-12-25'));
  await page.locator('#open').click();
  const day = (iso: string) => page.locator(`${panel} [data-day="${Date.parse(iso) / 864e5}"]`);
  const [previous, next] = [page.getByRole('button', { name: 'Previous month' }), page.getByRole('button', { name: 'Next month' })];
  await expect(day('2026-12-09')).toHaveAttribute('aria-disabled', 'true');
  await expect(day('2026-12-25')).toHaveAttribute('aria-disabled', 'true');
  await expect(day('2026-12-10')).not.toHaveAttribute('aria-disabled');
  // Playwright waits for aria-disabled buttons unless forced.
  await day('2026-12-25').click({ force: true });
  await day('2026-12-09').click({ force: true });
  await expect(page.locator(panel)).toBeVisible();
  expect(await value(page)).toBe('2026-12-28');
  await expect(previous).toHaveAttribute('aria-disabled', 'true');
  await next.click();
  await expect(next).toBeFocused();
  await expect(page.getByRole('grid', { name: 'January 2027' })).toBeVisible();
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await next.click({ force: true });
  await expect(page.getByRole('grid', { name: 'January 2027' })).toBeVisible();
  await expect(page.locator(`${panel} option:not(:disabled)`).filter({ hasText: /^\d+$/ })).toHaveText(['2026', '2027']);
  // The keyboard stops at the last day.
  await day('2027-01-20').focus();
  await page.keyboard.press('PageDown');
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => focused(page)).toBe('2027-01-20');
  await page.keyboard.press('Escape');

  for (const [text, problem] of [['09/12/2026', 'min'], ['21/01/2027', 'max'], ['25/12/2026', 'unavailable'], ['24/12/2026', null]] as const) {
    await page.locator('#day').fill(text);
    await expect.poll(() => reason(page), text).toBe(problem);
  }
  await set(page, { min: '2026-12-25' });
  await expect.poll(() => reason(page)).toBe('min');
});

test('month and year lists, Tab and Escape', async ({ page }) => {
  await load(page);
  await page.locator('#day').focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => focused(page)).toBe('2026-12-28');
  const [month, year] = [page.getByRole('combobox', { name: 'Month' }), page.getByRole('combobox', { name: 'Year' })];
  await year.selectOption('1990');
  await month.selectOption('2');
  await expect(page.getByRole('grid', { name: 'February 1990' })).toBeVisible();
  await expect(page.locator(`${panel} [role=status]`)).toHaveText('February 1990');
  await expect(year).toHaveValue('1990');
  // Tab stays inside the calendar, with one stop for the days.
  await month.focus();
  const stops: (string | null | undefined)[] = [];
  for (let press = 0; press < 5; press++) {
    await page.keyboard.press('Tab');
    stops.push(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')));
  }
  expect(stops).toEqual(['Year', 'Next month', expect.stringContaining('28 February 1990'), 'Previous month', 'Month']);
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Previous month' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator(panel)).toHaveCount(0);
  await expect(page.locator('#day')).toBeFocused();
  expect(await value(page)).toBe('2026-12-28');

  // A click on the button closes it again, and so does a click outside.
  for (const outside of ['#open', '#example']) {
    await page.locator('#open').click();
    await expect(page.locator(panel)).toBeVisible();
    await expect(page.locator('#open')).toHaveAttribute('aria-expanded', 'true');
    await page.locator(outside).click({ force: true });
    await expect(page.locator(panel)).toHaveCount(0);
    await expect(page.locator('#open')).toHaveAttribute('aria-expanded', 'false');
  }

  await page.locator('#ask').click();
  await page.locator('#inner-open').click();
  await expect(page.locator(panel)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator(panel)).toHaveCount(0);
  await expect(page.locator('#dialog')).toBeVisible();
  await expect(page.locator('#inner-open')).toBeFocused();
});

test('language, form control and disabled state', async ({ page }) => {
  await load(page);
  const field = page.locator('#day');
  await set(page, { locale: 'ar-u-nu-arab' });
  await expect(field).toHaveValue('٢٨/١٢/٢٠٢٦');
  await page.locator('#open').click();
  // Weeks start on Saturday in Arabic, and the words come with the language.
  await expect(page.locator(`${panel} th`).first()).toHaveAttribute('aria-label', 'السبت');
  await expect(page.getByRole('button', { name: 'الشهر التالي' })).toBeVisible();
  await page.keyboard.press('Escape');
  await set(page, { locale: 'not a locale' });
  await expect(field).toHaveValue('12/28/2026');

  // Without a locale, the nearest lang attribute decides.
  await page.locator('#plain').focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(`${panel} th`).first()).toHaveAttribute('aria-label', 'الأحد');
  await page.keyboard.press('Enter');
  await expect(page.locator('#plain')).toHaveValue('28/12/2026');

  await set(page, { locale: 'en-GB' });
  const control = (code: string) => page.evaluate((text) => new Function('control', text)((window as any).app.day$), code);
  await field.fill('nonsense');
  await control("control.setValue('2027-03-01')");
  await expect(field).toHaveValue('01/03/2027');
  expect(await control('return control.valid')).toBe(true);
  await field.blur();
  await control('control.markAsUntouched()');
  await page.locator('#open').click();
  expect(await control('return control.touched')).toBe(false);
  await control('control.disable()');
  await expect(page.locator(panel)).toHaveCount(0);
  await expect(field).toBeDisabled();
  await expect(page.locator('#open')).toBeDisabled();
  await control('control.enable(); control.reset()');
  await expect(field).toHaveValue('');
  await expect(page.locator('#open')).toHaveAttribute('aria-label', 'Choose a date');
  await field.evaluate((node: HTMLInputElement) => { node.readOnly = true; });
  await page.locator('#open').click();
  await expect(page.locator(panel)).toHaveCount(0);
});

for (const dir of ['ltr', 'rtl']) {
  test(`calendar stays on a small screen with a wide font in ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await load(page, dir);
    await page.addStyleTag({ content: 'body{padding:40px 16px 600px}.r-calendar-note{letter-spacing:8px}' });
    await set(page, { both: true });
    await page.locator('#open').click();
    for (const kind of ['Hijri', 'Gregorian']) {
      await page.getByRole('button', { name: kind }).click();
      await expect(page.getByRole('button', { name: kind })).toHaveAttribute('aria-pressed', 'true');
      const [calendar, days] = [await box(page, panel), await box(page, `${panel} table`)];
      expect(calendar.left).toBeGreaterThanOrEqual(7.5);
      expect(calendar.right).toBeLessThanOrEqual(312.5);
      near(days.left - calendar.left, calendar.right - days.right);
      for (const part of ['.r-calendar-bar', '.r-calendar-kinds', '.r-calendar-note']) near((await box(page, part)).width, days.width);
    }
  });
}
