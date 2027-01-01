import { expect, test } from './desktop-app';

const SPANISH = 'Te damos la bienvenida';
const ENGLISH = 'Welcome';

for (const [locale, title, lang] of [
  ['en-GB', ENGLISH, 'en'],
  ['es-MX', SPANISH, 'es'],
  ['fr-FR', SPANISH, 'es'],
]) {
  test(`opens for the first time in "${lang}" on a computer in ${locale}`, async ({ launch }) => {
    const { page } = await launch({ locale });
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
  });
}

test('changes the language at once and keeps it after reopening', async ({ launch }) => {
  const first = await launch({ locale: 'en-GB' });
  await first.page.getByRole('textbox').fill('Iglesia de Prueba');
  await first.page.keyboard.press('Enter');

  // With the keyboard, as in any other group of options.
  const settings = first.page.getByRole('link', { name: 'Settings' });
  await settings.press('Enter');
  await expect(settings).toBeFocused();
  await expect(first.page.getByRole('radio', { name: 'English' })).toBeChecked();
  await first.page.keyboard.press('Tab');
  await expect(first.page.getByRole('radio', { name: 'English' })).toBeFocused();
  await first.page.keyboard.press('ArrowLeft');
  await expect(first.page.getByRole('radio', { name: 'Español' })).toBeFocused();
  await expect(first.page.getByRole('radio', { name: 'Español' })).toBeChecked();
  await expect(first.page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
  await expect(first.page.getByRole('link', { name: 'Inicio' })).toBeVisible();
  await expect(first.page.locator('html')).toHaveAttribute('lang', 'es');
  await first.app.close();

  const second = await launch({ locale: 'en-GB' });
  await second.page.getByRole('link', { name: 'Ajustes' }).click();
  await expect(second.page.getByRole('radio', { name: 'Español' })).toBeChecked();
});

test('changes the language from its own screen in a narrow window', async ({ launch }) => {
  const { app, page } = await launch({ locale: 'es-ES' });
  await page.getByRole('textbox').fill('Iglesia de Prueba');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(400, 700),
  );

  await page.getByRole('link', { name: /Idioma/ }).click();
  await expect(page.getByRole('link', { name: 'Inicio' })).toBeHidden();
  await page.getByRole('radio', { name: /English/ }).click();
  await expect(page.getByRole('heading', { name: 'Language' })).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('link', { name: /Language.*English/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Home' })).toBeVisible();
});
