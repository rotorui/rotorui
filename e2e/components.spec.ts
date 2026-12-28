import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const load = async (page: Page, dir: string, style = '') => {
  await page.route('**/fixture', (route) => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html lang="en" dir="${dir}"><head><meta charset="utf-8"><link rel="stylesheet" href="/dist/rotor.min.css"><style>body{padding:100px 300px}${style}</style></head><body><app-root></app-root></body></html>`,
  }));
  await page.goto('/fixture');
  await page.addScriptTag({ path: 'test-results/components-app.js' });
  await expect(page.locator('#trigger')).toBeVisible();
};
const box = (page: Page, selector: string) => page.locator(selector).evaluate((node) => {
  const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
  return { left, right, top, bottom, width, height };
});
const events = (page: Page) => page.evaluate(() => (window as any).app.events as string[]);
const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1);

for (const dir of ['ltr', 'rtl']) {
  const rtl = dir === 'rtl';
  const [forward, back] = rtl ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];

  test.describe(dir, () => {
    test('menu lines up with its button', async ({ page }) => {
      await load(page, dir);
      const edges = async (trigger: string) => {
        await page.locator(trigger).click();
        const [button, menu] = [await box(page, trigger), await box(page, '#menu')];
        await page.keyboard.press('Escape');
        await expect(page.locator('#menu')).toBeHidden();
        near(menu.top, button.bottom + 4);
        return { left: menu.left - button.left, right: menu.right - button.right };
      };
      near((await edges('#trigger'))[rtl ? 'right' : 'left'], 0);
      // This button shows left-to-right text, but the menu still follows the page.
      near((await edges('#second'))[rtl ? 'right' : 'left'], 0);
      await page.evaluate(() => (window as any).app.placement.set('end'));
      near((await edges('#trigger'))[rtl ? 'left' : 'right'], 0);
    });

    test('menu stays on a small screen and follows scrolling', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 420 });
      await load(page, dir, 'body{padding:330px 0 900px}');
      const inside = async (selector: string) => {
        const menu = await box(page, selector);
        expect(menu.left).toBeGreaterThanOrEqual(7.5);
        expect(menu.right).toBeLessThanOrEqual(312.5);
        expect(menu.top).toBeGreaterThanOrEqual(7.5);
        expect(menu.bottom).toBeLessThanOrEqual(412.5);
        return menu;
      };
      await page.locator('#trigger').click();
      near((await inside('#menu')).bottom, (await box(page, '#trigger')).top - 4);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press(forward!);
      await expect(page.locator('#copy')).toBeFocused();
      await inside('#sub');
      await page.keyboard.press('Escape');
      await page.evaluate(() => scrollTo(0, 300));
      // WebKit on a busy machine can take seconds to draw a frame, and it reports scrolling with the frame.
      await expect.poll(async () => Math.abs((await box(page, '#menu')).top - (await box(page, '#trigger')).bottom - 4), { timeout: 10_000 }).toBeLessThan(1);
    });

    test('submenu opens along the line with the matching arrow key', async ({ page }) => {
      await load(page, dir);
      await page.locator('#trigger').focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('#more')).toBeFocused();
      await page.keyboard.press(back!);
      await expect(page.locator('#sub')).toBeHidden();
      await page.keyboard.press(forward!);
      await expect(page.locator('#copy')).toBeFocused();
      const [item, sub] = [await box(page, '#more'), await box(page, '#sub')];
      near(rtl ? sub.right : sub.left, rtl ? item.left : item.right);
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('#print')).toBeFocused();
      await page.keyboard.press(back!);
      await expect(page.locator('#more')).toBeFocused();
      await expect(page.locator('#sub')).toBeHidden();
      await expect(page.locator('#menu')).toBeVisible();
      await page.locator('#more').click();
      await page.locator('#print').click();
      await expect(page.locator('#menu')).toBeHidden();
      await expect(page.locator('#trigger')).toBeFocused();
      await expect.poll(() => events(page)).toEqual(['print']);
    });
  });
}

for (const dir of ['ltr', 'rtl']) {
  test(`tabs in ${dir}`, async ({ page }) => {
    await load(page, dir);
    const [forward, back] = dir === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    const open = async (name: string) => {
      await expect(page.getByRole('tabpanel', { name, exact: true })).toHaveText(`Panel ${name}`);
      await expect(page.locator('[role=tabpanel]:visible')).toHaveCount(1);
      await expect(page.locator('[role=tab][aria-selected=true][tabindex="0"]')).toHaveText(name);
      await expect(page.locator('[role=tab][tabindex="0"]')).toHaveCount(1);
    };
    await open('one');
    await page.getByRole('tab', { name: 'one' }).focus();
    for (const [key, name] of [[forward, 'two words'], [forward, 'three'], [forward, 'one'], [back, 'three'], ['Home', 'one'], ['End', 'three'], [back, 'two words']]) {
      await page.keyboard.press(key!);
      await expect(page.getByRole('tab', { name: name! })).toBeFocused();
      await open(name!);
    }
    expect(await page.evaluate(() => (window as any).app.tab())).toBe('two words');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('tabpanel')).toBeFocused();
    await page.evaluate(() => (window as any).app.tab.set('three'));
    await open('three');
    await page.evaluate(() => (window as any).app.tabs.set(['one', 'two words']));
    await open('one');
    await page.getByRole('tab', { name: 'two words' }).click();
    await open('two words');
  });

  test(`select list lines up with its field in ${dir}`, async ({ page }) => {
    await load(page, dir, 'body{padding:250px 300px 900px}');
    await page.locator('#city').click();
    const list = page.locator('rotor-options:popover-open');
    const edges = async () => [await box(page, '#city'), await box(page, 'rotor-options:popover-open')] as const;
    let [field, panel] = await edges();
    near(panel.left, field.left);
    near(panel.right, field.right);
    near(panel.top, field.bottom + 4);
    expect(panel.height).toBeLessThanOrEqual(321);
    // The list keeps the highlighted option in view and stays on its side when it gets shorter.
    for (let press = 0; press < 12; press++) await page.keyboard.press('ArrowDown');
    const active = await box(page, 'rotor-options [data-active]');
    expect(active.bottom).toBeLessThanOrEqual(panel.bottom + 1);
    await page.setViewportSize({ width: 1280, height: Math.round(field.bottom + 90) });
    await expect.poll(async () => { [field, panel] = await edges(); return Math.abs(panel.bottom - field.top + 4); }).toBeLessThan(1);
    await page.keyboard.insertText('jed');
    await expect(list.getByRole('option')).toHaveCount(1);
    [field, panel] = await edges();
    near(panel.bottom, field.top - 4);
  });
}

test('select keyboard and search', async ({ page }) => {
  await load(page, 'rtl');
  const field = page.getByRole('combobox', { name: 'City' });
  const options = page.locator('rotor-options:popover-open [role=option]');
  const value = () => page.evaluate(() => (window as any).app.city.value);
  const search = async (text: string) => {
    await field.fill(text);
    await expect(field).toHaveAttribute('aria-expanded', 'true');
  };
  await expect(field).toHaveValue('Dammam');
  await field.focus();
  await expect(options).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(options).toHaveCount(20);
  await expect(page.getByRole('listbox', { name: 'City' })).toBeVisible();
  const activeText = () => field.evaluate((node) => document.getElementById(node.getAttribute('aria-activedescendant')!)?.textContent);
  await expect.poll(activeText).toBe('Dammam');
  await expect(page.locator('[aria-selected=true][role=option]')).toHaveText('Dammam');
  // Passes over the disabled option.
  await page.keyboard.press('ArrowDown');
  await expect.poll(activeText).toBe('الرياض');
  await page.keyboard.press('Enter');
  await expect(options).toHaveCount(0);
  await expect(field).toHaveValue('الرياض');
  expect(await value()).toBe(4);

  // Different spellings and keyboards find the same place.
  for (const [text, label] of [['ابها', 'أبها'], ['رياض', 'الرياض'], ['مكه', 'مكة المكرمة'], ['مکہ', 'مكة المكرمة'], ['كراتشي'.slice(0, 3), 'کراچی'], ['zone 5', 'Zone ٥'], ['DAM', 'Dammam']]) {
    await search(text!);
    await expect.poll(activeText).toBe(label);
  }
  await search('da');
  await expect(options).toHaveText(['Dammam', 'Jeddah']);

  await search('xyz');
  await expect(page.locator('rotor-options:popover-open [role=status]')).toHaveText('No results');
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('xyz');
  await page.keyboard.press('Escape');
  await expect(field).toHaveValue('الرياض');
  await expect(options).toHaveCount(0);

  await field.focus();
  await page.keyboard.press('ArrowDown');
  await expect(options).toHaveCount(20);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('tab', { name: 'one' })).toBeFocused();
  await search('xyz');
  await page.keyboard.press('Tab');
  await expect(field).toHaveValue('الرياض');
  expect(await page.evaluate(() => (window as any).app.city.touched)).toBe(true);
  await search('dammam');
  await page.keyboard.press('Tab');
  await expect(field).toHaveValue('Dammam');
  expect(await value()).toBe(2);
  await search('off');
  await page.keyboard.press('Tab');
  await expect(field).toHaveValue('Dammam');
  expect(await value()).toBe(2);
  await search('');
  await expect(options).toHaveCount(20);
  await page.keyboard.press('Tab');
  await expect(field).toHaveValue('');
  expect(await value()).toBeNull();

  // Enter submits the form only when the list is closed.
  expect(await events(page)).toEqual([]);
  await field.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => events(page)).toEqual(['submit']);
});

test('select mouse and form control', async ({ page }) => {
  await load(page, 'rtl');
  const field = page.locator('#city');
  const options = page.locator('rotor-options:popover-open [role=option]');
  await field.click();
  await options.filter({ hasText: 'Off' }).click({ force: true });
  await expect(options).toHaveCount(20);
  await options.filter({ hasText: 'Jeddah' }).click();
  await expect(options).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Jeddah');
  await field.click();
  await page.mouse.click(5, 5);
  await expect(options).toHaveCount(0);
  await page.evaluate(() => (window as any).app.city.setValue(5));
  await expect(field).toHaveValue('أبها');
  await page.evaluate(() => (window as any).app.cities.update((all: any[]) => all.map((city) => ({ ...city, label: `${city.label}!` }))));
  await expect(field).toHaveValue('أبها!');
  await page.evaluate(() => (window as any).app.city.disable());
  await expect(field).toBeDisabled();

  // Escape in a dialog closes only the list.
  await page.locator('#open').click();
  await page.locator('#inner-select').click();
  await expect(options).toHaveCount(20);
  await page.keyboard.press('Escape');
  await expect(options).toHaveCount(0);
  await expect(page.locator('#dialog')).toBeVisible();
  await page.locator('#inner-select').click();
  await options.first().click();
  await expect(page.locator('#inner-select')).toHaveValue('Jeddah!');
});

test('buttons do not submit the form around them', async ({ page }) => {
  await load(page, 'ltr');
  expect(await page.locator('#trigger, #open, #edit').evaluateAll((nodes) => nodes.map((node) => (node as HTMLButtonElement).type))).toEqual(['button', 'button', 'button']);
});

test('menu keyboard', async ({ page }) => {
  await load(page, 'rtl');
  const trigger = page.locator('#trigger');
  const focused = (id: string) => expect(page.locator(`#${id}`)).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.focus();
  await page.keyboard.press('ArrowUp');
  await focused('ask');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('menu', { name: 'Actions' })).toBeVisible();
  for (const [key, id] of [['ArrowDown', 'edit'], ['ArrowUp', 'ask'], ['Home', 'edit'], ['End', 'ask'], ['m', 'more'], ['m', 'off'], ['m', 'more']]) {
    await page.keyboard.press(key!);
    await focused(id!);
  }
  // An alef finds others with different marks, one after the other. Playwright has no Arabic keys to press.
  const type = (key: string) => page.evaluate((key) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })), key);
  await page.waitForTimeout(750);
  await type('ا');
  await focused('arabic');
  await page.waitForTimeout(750);
  await type('أ');
  await focused('link');
  await page.waitForTimeout(750);
  await type('أ');
  await type('ر');
  await focused('arabic');
  await page.keyboard.press('ArrowUp');
  await focused('off');
  await page.keyboard.press('Enter');
  await expect(page.locator('#menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await focused('trigger');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowDown');
  await focused('edit');
  await page.keyboard.press('Tab');
  await expect(page.locator('#menu')).toBeHidden();
  await focused('second');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('#menu')).toBeHidden();
  await expect.poll(() => events(page)).toEqual(['edit']);
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Space');
  await expect(page).toHaveURL(/#link$/);
});

test('menu mouse', async ({ page }) => {
  await load(page, 'rtl');
  const [trigger, second, menu] = [page.locator('#trigger'), page.locator('#second'), page.locator('#menu')];
  await trigger.click();
  await expect(menu).toBeVisible();
  await trigger.click();
  await expect(menu).toBeHidden();
  await trigger.click();
  await page.mouse.click(5, 5);
  await expect(menu).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await page.locator('#off').click({ force: true });
  await expect(menu).toBeVisible();
  await page.locator('#more').click();
  await expect(page.locator('#sub')).toBeVisible();
  await page.locator('#more').click();
  await expect(page.locator('#sub')).toBeHidden();
  await second.evaluate((node) => (node as HTMLElement).click());
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.locator('#edit').click();
  await expect(second).toBeFocused();
  await expect.poll(() => events(page)).toEqual(['edit']);
});

test('dialog closes and returns its result and focus', async ({ page }) => {
  await load(page, 'rtl', 'body{min-height:3000px}');
  const dialog = page.locator('#dialog');
  await expect(dialog).toBeHidden();
  const before = await box(page, '#before');
  await page.locator('#open').click();
  await expect(page.getByRole('dialog', { name: 'Title' })).toBeVisible();
  near((await box(page, '#before')).left, before.left);
  await page.mouse.move(5, 5);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#open')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.getAttribute('style') ?? '')).toBe('');

  await page.locator('#open').click();
  await page.locator('#yes').click();
  await expect(page.locator('#open')).toBeFocused();

  // From a menu, focus goes back to the menu's button.
  await page.locator('#trigger').click();
  await page.locator('#ask').click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
  await expect(page.locator('#trigger')).toBeFocused();
  await expect.poll(() => events(page)).toEqual(['closed:', 'closed:yes', 'closed:']);
});

test('only the innermost part closes', async ({ page }) => {
  await load(page, 'rtl');
  const [dialog, inner] = [page.locator('#dialog'), page.locator('#inner')];
  await page.locator('#open').click();
  for (const close of [() => page.keyboard.press('Escape'), () => page.mouse.click(5, 5)]) {
    await page.locator('#inner-trigger').click();
    await expect(inner).toBeVisible();
    await close();
    await expect(inner).toBeHidden();
    await expect(dialog).toBeVisible();
  }
  const words = await box(page, '#words');
  await page.mouse.move(words.right - 5, words.top + 5);
  await page.mouse.down();
  await page.mouse.move(5, 5);
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
});

test('a dialog that needs an answer cannot be dismissed', async ({ page }) => {
  await load(page, 'ltr');
  await page.locator('#strict-open').click();
  for (let press = 0; press < 3; press++) await page.keyboard.press('Escape');
  await page.mouse.click(5, 5);
  await expect(page.getByRole('dialog', { name: 'Strict' })).toBeVisible();
  await page.locator('#done').click();
  await expect(page.locator('#strict')).toBeHidden();
});

test('removing an open dialog frees the page', async ({ page }) => {
  await load(page, 'ltr');
  await page.locator('#temporary-open').click();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');
  await page.locator('#remove').click();
  await expect(page.locator('#temporary')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
});

for (const lang of ['ar', 'ur', 'en']) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`Angular demo in ${lang}, ${colorScheme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      const check = async () => expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto('/angular/');
      await page.locator(`[data-lang=${lang}]`).click();
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

      await page.locator('.visit > button').nth(1).focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press(lang === 'en' ? 'ArrowRight' : 'ArrowLeft');
      const items = page.locator('.r-menu:popover-open > :is(a, button)');
      await expect(items).toHaveCount(6);
      expect(await items.evaluateAll((nodes) => nodes.filter((node) => node.getBoundingClientRect().height < 43.9 || node.scrollWidth > node.clientWidth + 1).length)).toBe(0);
      await check();

      await page.keyboard.press('Escape');
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      await expect(page.locator('dialog')).toBeVisible();
      await check();
      await page.locator('dialog .r-btn-danger').click();
      await expect(page.locator('.visit')).toHaveCount(2);
      await expect(page.locator('main > [role=status]')).not.toBeEmpty();

      await page.getByRole('tab').nth(1).click();
      await check();
      await page.locator('form .r-btn-primary').click();
      await expect(page.locator('#city')).toBeFocused();
      await expect(page.locator('#city-error')).not.toBeEmpty();
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('rotor-options [role=option]')).toHaveCount(15);
      await check();
      await page.keyboard.insertText('zzz');
      await expect(page.locator('rotor-options [role=status]')).not.toBeEmpty();
      await check();
      await page.keyboard.press('Escape');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await page.locator('form .r-btn-primary').click();
      await expect(page.locator('#city-error')).toBeEmpty();

      await expect(page.locator('#date')).toBeFocused();
      await expect(page.locator('#date-error')).not.toBeEmpty();
      await page.locator('.r-date > button').click();
      const calendar = page.locator('rotor-calendar:popover-open');
      await expect(calendar).toBeVisible();
      for (const kind of [1, 0]) {
        await calendar.locator('.r-calendar-kinds > button').nth(kind).click();
        await check();
        const [left, right] = await calendar.evaluate((node) => [node.getBoundingClientRect().left, node.getBoundingClientRect().right]);
        expect(left).toBeGreaterThanOrEqual(7.5);
        expect(right).toBeLessThanOrEqual(312.5);
        expect(await calendar.locator('button, select, th').evaluateAll((nodes) => nodes.filter((node) => node.scrollWidth > node.clientWidth + 1).map((node) => node.textContent))).toEqual([]);
        expect(await calendar.locator('td > button').evaluateAll((nodes) => nodes.filter((node) => node.getBoundingClientRect().width < 38 || node.getBoundingClientRect().height < 39.9).length)).toBe(0);
      }
      await calendar.locator('.r-calendar-bar > button').last().click();
      await calendar.locator('td > button:not([aria-disabled])').last().click();
      await page.locator('form .r-btn-primary').click();
      await expect(page.locator('#date-error')).toBeEmpty();
      await expect(page.locator('main > .r-card + [role=status], main > [role=status]').first()).not.toBeEmpty();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      expect(errors).toEqual([]);
    });
  }
}
