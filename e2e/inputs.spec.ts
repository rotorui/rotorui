import { expect, test, type Page } from '@playwright/test';

async function mount(page: Page, html: string, type: string, options = {}): Promise<void> {
  await page.goto('/');
  await page.setContent(html);
  await page.evaluate(async ([type, options]) => {
    const { attachInput } = await import(new URL('/dist/rotorui-inputs.js', location.href).href);
    const field = attachInput(document.querySelector('#field'), { type, ...(options as object) });
    Object.assign(window, { field });
  }, [type, options] as const);
}
const clean = (page: Page) => page.evaluate(() => (window as any).field.value as string);
const caret = (page: Page) => page.locator('#field').evaluate((el: HTMLInputElement) => el.selectionStart);
const align = (page: Page) => page.locator('#field').evaluate((el) => getComputedStyle(el).textAlign);
async function type(page: Page, text: string): Promise<void> {
  await page.locator('#field').focus();
  for (const char of text) await page.keyboard.insertText(char);
}

const pages = {
  rtl: ['<div dir="rtl"><input id="field"></div>', 'right'],
  ltr: ['<div dir="ltr"><input id="field"></div>', 'left'],
  'rtl inside ltr': ['<div dir="ltr"><div dir="rtl"><input id="field"></div></div>', 'right'],
  'ltr inside rtl': ['<div dir="rtl"><div dir="ltr"><input id="field"></div></div>', 'left'],
} as const;
const typed = [
  ['phone', '+٩٦٦ ٥٠١٢٣٤٥٦٧', '+966501234567', '+966501234567'],
  ['email', 'a.b@example.com', 'a.b@example.com', 'a.b@example.com'],
  ['iban', 'sa٠٣80000000608010167519', 'SA03 8000 0000 6080 1016 7519', 'SA0380000000608010167519'],
  ['amount', '۱۲۳۴۵۶۷٫۸۹', '1,234,567.89', '1234567.89'],
  ['otp', '١٢٣٤٥٦٧', '123456', '123456'],
] as const;

for (const [name, [html, side]] of Object.entries(pages)) {
  for (const [kind, input, shown, value] of typed) {
    test(`${kind} typed in ${name}`, async ({ page }) => {
      await mount(page, html, kind);
      await type(page, input);
      await expect(page.locator('#field')).toHaveValue(shown);
      expect(await clean(page)).toBe(value);
      expect(await caret(page)).toBe(shown.length);
      await expect(page.locator('#field')).toHaveCSS('direction', 'ltr');
      expect(await align(page)).toBe(side);
    });
  }
}

test('email works in type="email"', async ({ page }) => {
  await mount(page, '<div dir="rtl"><input id="field" type="email"></div>', 'email');
  await type(page, 'a@example.com');
  expect(await clean(page)).toBe('a@example.com');
});

test('text inserted in one go is converted', async ({ page }) => {
  await mount(page, pages.rtl[0], 'amount');
  await page.locator('#field').focus();
  await page.keyboard.insertText('١٬٢٣٤٫٥');
  await expect(page.locator('#field')).toHaveValue('1,234.5');
});

// Maskito handles drop and paste in the same branch. A real paste would touch the system clipboard.
test('dropped text is converted', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Needs the Chrome DevTools Protocol');
  await mount(page, pages.rtl[0], 'amount');
  const box = (await page.locator('#field').boundingBox())!;
  const client = await page.context().newCDPSession(page);
  for (const type of ['dragEnter', 'dragOver', 'drop'] as const) {
    await client.send('Input.dispatchDragEvent', {
      type, x: box.x + box.width / 2, y: box.y + box.height / 2,
      data: { items: [{ mimeType: 'text/plain', data: '١٬٢٣٤٫٥' }], dragOperationsMask: 1 },
    });
  }
  await expect(page.locator('#field')).toHaveValue('1,234.5');
});

test('autofill is tidied', async ({ page }) => {
  await mount(page, pages.rtl[0], 'phone');
  await page.locator('#field').evaluate((el: HTMLInputElement) => {
    el.value = '\u2066+٩٦٦ 50-123-4567\u2069';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.locator('#field')).toHaveValue('+966501234567');
});

test('caret stays in place when editing the middle', async ({ page }) => {
  await mount(page, pages.rtl[0], 'amount');
  await type(page, '1234');
  await page.locator('#field').evaluate((el: HTMLInputElement) => el.setSelectionRange(1, 1));
  await page.keyboard.insertText('٩');
  await expect(page.locator('#field')).toHaveValue('19,234');
  expect(await caret(page)).toBe(2);
  await page.keyboard.press('Backspace');
  await expect(page.locator('#field')).toHaveValue('1,234');
  expect(await caret(page)).toBe(1);
});

test('backspace passes over IBAN spaces', async ({ page }) => {
  await mount(page, pages.rtl[0], 'iban');
  await type(page, 'SA038');
  await expect(page.locator('#field')).toHaveValue('SA03 8');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  expect(await clean(page)).toBe('SA0');
});

test('undo restores the previous value', async ({ page }) => {
  await mount(page, pages.rtl[0], 'amount');
  await type(page, '١٢٣٤');
  await page.keyboard.press('Control+z');
  await expect(page.locator('#field')).toHaveValue('123');
});

test('alignment follows a direction change', async ({ page }) => {
  await mount(page, pages.rtl[0], 'phone');
  await page.locator('div').evaluate((el) => el.setAttribute('dir', 'ltr'));
  expect(await align(page)).toBe('left');
});

test('page styles win over the default alignment', async ({ page }) => {
  await mount(page, `<style>input{text-align:center}</style>${pages.rtl[0]}`, 'phone');
  expect(await align(page)).toBe('center');
});

test('destroy restores the input', async ({ page }) => {
  await mount(page, '<input id="field" dir="auto" inputmode="text">', 'phone');
  await page.evaluate(() => (window as any).field.destroy());
  expect(await page.locator('#field').evaluate((el) => el.outerHTML)).toBe('<input id="field" dir="auto" inputmode="text">');
  await type(page, 'abc');
  await expect(page.locator('#field')).toHaveValue('abc');
});

test('number inputs are refused with a clear message', async ({ page }) => {
  await expect(mount(page, '<input id="field" type="number">', 'amount')).rejects.toThrow('Use type="text"');
});
