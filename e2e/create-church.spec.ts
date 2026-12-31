import { expect, test } from './desktop-app';

// Works with the computer in Spanish or English.
const CREATE = /^(Crear mi iglesia|Create my church)$/;
const NAME = /^(Nombre de la iglesia|Church name)$/;
const NAME_REQUIRED = /Escribe el nombre para continuar|Enter the name to continue/;
const LOCAL_DATA = /Se guardan solo en este dispositivo|It is stored only on this device/;

test('creates a church and finds it again offline after reopening the app', async ({ launch }) => {
  const first = await launch();
  await expect(first.page.getByText(LOCAL_DATA)).toBeVisible();

  await first.page.getByRole('textbox', { name: NAME }).fill('   ');
  await first.page.getByRole('button', { name: CREATE }).click();
  await expect(first.page.getByText(NAME_REQUIRED)).toBeVisible();

  await first.page.getByRole('textbox', { name: NAME }).fill('Iglesia de Prueba');
  await first.page.getByRole('button', { name: CREATE }).click();
  await expect(first.page.getByRole('heading', { name: 'Iglesia de Prueba' })).toBeVisible();
  await first.app.close();

  const second = await launch();
  await second.app.context().setOffline(true);
  await second.page.reload();
  await expect(second.page.getByRole('heading', { name: 'Iglesia de Prueba' })).toBeVisible();
  await expect(second.page.getByRole('button', { name: CREATE })).toBeHidden();
});

test('keeps the page isolated from Node.js and from the network', async ({ launch }) => {
  const { app, page } = await launch();
  await expect(page.getByRole('button', { name: CREATE })).toBeVisible();

  // Expo adds its own `process`, without the versions that Node.js has.
  const node = await page.evaluate(() => ({
    require: 'require' in window,
    version: window.process?.versions?.node,
  }));
  expect(node).toEqual({ require: false, version: undefined });

  const connected = await page.evaluate(() =>
    fetch('https://example.com').then(
      () => true,
      () => false,
    ),
  );
  expect(connected).toBe(false);
  expect(await page.evaluate(() => navigator.storage.persisted())).toBe(true);

  // The data goes to the folder of this test, never to the one of the real app.
  expect(await app.evaluate(({ app }) => app.getPath('userData'))).toContain('myc-e2e-');
});
