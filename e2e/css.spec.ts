import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const load = async (page: Page, body: string, head = '', attributes = 'lang="en"') => {
  await page.route('**/fixture', (route) => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html ${attributes}><head><meta charset="utf-8"><link rel="stylesheet" href="/dist/rotor.min.css">${head}</head><body>${body}</body></html>`,
  }));
  await page.goto('/fixture');
};

const everything = `<main class="r-container r-stack">
  <h1>Heading</h1>
  <p><a href="#">A link</a></p>
  <ul><li>One</li><li>Two</li></ul>
  <div class="r-row"><button class="r-btn r-btn-primary">Save <svg class="r-flip" width="16" height="16"></svg></button><button class="r-btn">Cancel it</button><span class="r-push">End</span></div>
  <div class="r-grid"><div class="r-card">One</div><div class="r-card r-end"><span>Two</span></div><div class="r-card r-center"><span>Three</span></div></div>
  <div class="r-field"><label class="r-label" for="a">Name</label><input class="r-input" id="a"><p class="r-hint"><span>Hint</span></p></div>
  <label class="r-check"><input type="checkbox"><span>Agree</span></label>
  <ul class="r-nav"><li><a href="#" aria-current="page">Home</a></li><li><a href="#">Bills</a></li></ul>
  <ul class="r-nav r-nav-column"><li><a href="#">Home</a></li></ul>
  <ol class="r-crumbs"><li><a href="#">Home</a></li><li><a href="#">Bills</a></li><li><span>May</span></li></ol>
  <div class="r-alert r-tone-info"><svg></svg><p><span>Saved</span></p></div>
  <table class="r-table"><thead><tr><th>Name</th><th>Status</th></tr></thead><tbody><tr><th><span>One</span></th><td><span class="r-badge">New</span></td></tr></tbody></table>
</main>`;

test('every part mirrors exactly', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await load(page, everything);
  const boxes = (dir: string) => page.evaluate((next) => {
    document.documentElement.dir = next;
    const width = document.documentElement.clientWidth;
    return [...document.querySelectorAll('main, main *')].map((node) => {
      const box = node.getBoundingClientRect();
      return { name: `${node.tagName}.${node.className.toString()}`, start: next === 'rtl' ? width - box.right : box.left, top: box.top, width: box.width, height: box.height };
    });
  }, dir);
  const ltr = await boxes('ltr');
  const rtl = await boxes('rtl');
  expect(ltr.length).toBeGreaterThan(25);
  ltr.forEach((box, index) => {
    for (const key of ['start', 'top', 'width', 'height'] as const) expect(Math.abs(box[key] - rtl[index]![key]), `${box.name} ${key}`).toBeLessThan(1);
  });
});

test('a direction nested in the other keeps its own layout', async ({ page }) => {
  await load(page, `<div class="r-row" id="outer"><i>a</i><div dir="ltr" class="r-row" id="inner"><b>1</b><b>2</b><svg class="r-flip" width="9" height="9"></svg></div></div><svg class="r-flip" id="icon" width="9" height="9"></svg>`, '', 'lang="ar" dir="rtl"');
  const x = (selector: string) => page.locator(selector).evaluate((node) => node.getBoundingClientRect().left);
  expect(await x('#outer > i')).toBeGreaterThan(await x('#inner'));
  expect(await x('#inner > b:nth-child(1)')).toBeLessThan(await x('#inner > b:nth-child(2)'));
  await expect(page.locator('#icon')).toHaveCSS('scale', '-1 1');
  await expect(page.locator('#inner svg')).toHaveCSS('scale', 'none');
});

test('text settings follow the nearest language', async ({ page }) => {
  await load(page, `<p id="ar">نص <em>مهم</em></p><div lang="ur"><p id="ur">متن</p><p lang="en" id="en">Text <em>here</em></p></div>`, '', 'lang="ar" dir="rtl"');
  const style = (selector: string, name: 'fontFamily' | 'lineHeight' | 'fontStyle') => page.locator(selector).evaluate((node, key) => getComputedStyle(node)[key], name);
  expect(await style('#ur', 'fontFamily')).toContain('Nastaliq');
  expect(await style('#en', 'fontFamily')).not.toContain('Nastaliq');
  expect(await style('#ar', 'fontFamily')).toContain('Arabic');
  expect(parseFloat(await style('#ur', 'lineHeight'))).toBeCloseTo(35.2, 1);
  expect(parseFloat(await style('#ar', 'lineHeight'))).toBeCloseTo(28.8, 1);
  expect(parseFloat(await style('#en', 'lineHeight'))).toBeCloseTo(25.6, 1);
  expect(await style('#ar em', 'fontStyle')).toBe('normal');
  expect(await style('#en em', 'fontStyle')).toBe('italic');
});

test('a phone number keeps its order inside Arabic text', async ({ page }) => {
  await load(page, `<p>اتصل على <span class="r-ltr" id="phone">+966 50</span> الآن</p>`, '', 'lang="ar" dir="rtl"');
  const [plus, zero] = await page.locator('#phone').evaluate((node) => [0, 6].map((at) => {
    const range = document.createRange();
    range.setStart(node.firstChild!, at);
    range.setEnd(node.firstChild!, at + 1);
    return range.getBoundingClientRect().left;
  }));
  expect(plus).toBeLessThan(zero!);
});

test('numbers line up on the right and keep their minus sign first', async ({ page }) => {
  for (const attributes of ['lang="en" dir="ltr"', 'lang="ar" dir="rtl"']) {
    await load(page, '<table class="r-table"><tr><th>x</th><td class="r-num">1,180.00</td></tr><tr><th>x</th><td class="r-num">-150.00</td></tr></table>', '', attributes);
    const cells = await page.locator('.r-num').evaluateAll((nodes) => nodes.map((node) => {
      const at = (index: number) => {
        const range = document.createRange();
        range.setStart(node.firstChild!, index);
        range.setEnd(node.firstChild!, index + 1);
        return range.getBoundingClientRect();
      };
      return { first: at(0).left, end: at(node.textContent!.length - 1).right };
    }));
    expect(Math.abs(cells[0]!.end - cells[1]!.end)).toBeLessThan(1);
    expect(cells[1]!.first).toBeLessThan(cells[1]!.end - 20);
  }
});

test('breadcrumb arrows point along the text', async ({ page }) => {
  await load(page, ['ltr', 'rtl'].map((dir) => `<ol class="r-crumbs" dir="${dir}"><li>a</li><li>b</li></ol>`).join(''));
  const arrows = await page.locator('li + li').evaluateAll((nodes) => nodes.map((node) => {
    const style = getComputedStyle(node, '::before');
    return [style.rotate, parseFloat(style.borderRightWidth) > 0, parseFloat(style.borderLeftWidth) > 0];
  }));
  expect(arrows).toEqual([['45deg', true, false], ['-45deg', false, true]]);
});

test('page styles win, even when they load first', async ({ page }) => {
  await load(page, `<button class="r-btn r-btn-primary">Save</button><div class="r-stack" id="out" style="--r-gap:50px"><div class="r-stack" id="in"></div></div>`, '<style>button{border-radius:0;background:rgb(1, 2, 3)}</style>');
  await page.evaluate(() => document.head.prepend(document.querySelector('style')!));
  await expect(page.locator('button')).toHaveCSS('background-color', 'rgb(1, 2, 3)');
  await expect(page.locator('button')).toHaveCSS('border-radius', '0px');
  await expect(page.locator('#out')).toHaveCSS('row-gap', '50px');
  await expect(page.locator('#in')).toHaveCSS('row-gap', '16px');
});

for (const lang of ['ar', 'ur', 'en']) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`RotorCSS demo in ${lang}, ${colorScheme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto('/css/');
      await page.locator(`[data-lang=${lang}]`).click();
      await page.locator('#form .r-btn-primary').click();
      await expect(page.locator('#name-error')).not.toBeEmpty();
      await expect(page.locator('#name')).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      const small = await page.locator('.r-btn, .r-input, .r-check, .r-nav a').evaluateAll((nodes) => nodes.filter((node) => node.getBoundingClientRect().height < 43.9 || node.scrollWidth > node.clientWidth + 1).map((node) => node.outerHTML));
      expect(small).toEqual([]);
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}

for (const dir of ['ltr', 'rtl']) {
  test(`r-push reaches the end of a ${dir} row, whatever the item's own direction`, async ({ page }) => {
    await load(page, ['class="r-push"', 'class="r-push r-ltr"', 'class="r-push" dir="ltr"', 'class="r-push" dir="rtl"'].map((item) => `<div class="r-row"><b>a</b><span ${item}>b</span></div>`).join(''), '', `lang="en" dir="${dir}"`);
    const gaps = await page.locator('.r-row').evaluateAll((rows, rtl) => rows.map((row) => {
      const [outer, inner] = [row.getBoundingClientRect(), row.lastElementChild!.getBoundingClientRect()];
      return Math.round(rtl ? inner.left - outer.left : outer.right - inner.right);
    }), dir === 'rtl');
    expect(gaps).toEqual([0, 0, 0, 0]);
  });
}
