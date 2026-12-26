import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const lang of ['ar', 'ur', 'en']) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`demo in ${lang}, ${colorScheme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto('/');
      await page.locator(`[data-lang=${lang}]`).click();
      await expect(page.locator('html')).toHaveAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
      await page.locator('#iban').press('End');
      await page.locator('#iban').press('Backspace');
      await page.locator('#iban').blur();
      await expect(page.locator('#iban-error')).not.toBeEmpty();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}
