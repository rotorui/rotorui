import { expect, test } from '@playwright/test';

test('Angular forms hold the clean value', async ({ page }) => {
  await page.goto('/');
  await page.setContent('<html dir="rtl"><body><app-root></app-root></body></html>');
  await page.addScriptTag({ path: 'test-results/angular-app.js' });
  const form = (name: string) => page.evaluate((name) => {
    const { value, valid, touched, errors } = (window as any).form[name];
    return { value, valid, touched, errors };
  }, name);

  await expect(page.locator('#iban')).toHaveValue('SA03 8000 0000 6080 1016 7519');
  await expect(page.locator('#amount')).toHaveValue('1,234.5');
  expect(await form('iban')).toMatchObject({ valid: true, touched: false });

  await page.locator('#iban').focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await page.keyboard.insertText('٨');
  await page.locator('#amount').focus();
  expect(await form('iban')).toEqual({ value: 'SA0380000000608010167518', valid: false, touched: true, errors: { rotorInput: { type: 'iban' } } });

  await page.keyboard.press('Control+a');
  for (const char of '٩٨٧٦٫١٢٣٤') await page.keyboard.insertText(char);
  expect(await form('amount')).toMatchObject({ value: '9876.123', valid: true });

  await page.evaluate(() => { (window as any).form.amount.setValue(null); (window as any).form.iban.disable(); });
  await expect(page.locator('#amount')).toHaveValue('');
  await expect(page.locator('#iban')).toBeDisabled();
});
