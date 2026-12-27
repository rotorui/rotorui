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
      await expect(page.locator('[role=status]')).not.toBeEmpty();
      expect(errors).toEqual([]);
    });
  }
}
