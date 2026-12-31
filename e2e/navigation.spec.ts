import type { ElectronApplication, Locator, Page } from '@playwright/test';

import { version } from '../package.json';
import { expect, test } from './desktop-app';
import { CREATE, HOME, NAME, NAME_REQUIRED, SETTINGS, SLOGAN } from './labels';

/** The element has the focus and an outline or a thicker border shows it. */
async function expectVisibleFocus(element: Locator) {
  await expect(element).toBeFocused();
  const indicator = await element.evaluate((node) => {
    const style = getComputedStyle(node);
    const outline = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth);
    return Math.max(outline, parseFloat(style.borderTopWidth));
  });
  expect(indicator).toBeGreaterThanOrEqual(2);
}

async function resizeTo(page: Page, app: ElectronApplication, width: number) {
  await app.evaluate(
    ({ BrowserWindow }, size) => BrowserWindow.getAllWindows()[0].setContentSize(size, 700),
    width,
  );
  await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(width);
}

test('creates a church and moves around with the keyboard only', async ({ launch }) => {
  const { page } = await launch();
  const name = page.getByRole('textbox', { name: NAME });
  const create = page.getByRole('button', { name: CREATE });
  await expect(create).toBeVisible();

  await page.keyboard.press('Tab');
  await expectVisibleFocus(name);
  await page.keyboard.press('Tab');
  await expectVisibleFocus(create);

  // Without a name, the focus goes back to the field with the error.
  await page.keyboard.press('Enter');
  await expect(page.getByText(NAME_REQUIRED)).toBeVisible();
  await expectVisibleFocus(name);

  await page.keyboard.type('Iglesia de Prueba');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Iglesia de Prueba' })).toBeVisible();

  await page.keyboard.press('Tab');
  await expectVisibleFocus(page.getByRole('link', { name: HOME }));
  await page.keyboard.press('Tab');
  await expectVisibleFocus(page.getByRole('link', { name: SETTINGS }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: SETTINGS })).toBeVisible();
  await expect(page.getByText(new RegExp(`^(Versión|Version) ${version}$`))).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Iglesia de Prueba' })).toBeHidden();
});

test('adapts the welcome screen to the window and keeps what was typed', async ({ launch }) => {
  const { app, page } = await launch();
  const name = page.getByRole('textbox', { name: NAME });
  await resizeTo(page, app, 1200);
  await expect(page.getByText(SLOGAN)).toBeVisible();
  await name.fill('Iglesia de Prueba');

  await resizeTo(page, app, 400);
  await expect(page.getByText(SLOGAN)).toBeHidden();
  await expect(name).toHaveValue('Iglesia de Prueba');
});

test('moves the navigation when the window changes size', async ({ launch }) => {
  const { app, page } = await launch();
  await page.getByRole('textbox', { name: NAME }).fill('Iglesia de Prueba');
  await page.getByRole('button', { name: CREATE }).click();
  await page.getByRole('link', { name: SETTINGS }).click();
  const bar = page.getByRole('navigation');

  await resizeTo(page, app, 1200);
  await expect.poll(() => bar.boundingBox()).toMatchObject({ x: 0, y: 0, height: 700 });
  expect((await bar.boundingBox())!.width).toBeLessThan(400);

  await resizeTo(page, app, 400);
  await expect.poll(() => bar.boundingBox()).toMatchObject({ x: 0, width: 400 });
  const box = (await bar.boundingBox())!;
  expect(box.y + box.height).toBe(700);
  expect(box.height).toBeLessThan(120);

  // The section stays open.
  await expect(page.getByRole('heading', { name: SETTINGS })).toBeVisible();
});
