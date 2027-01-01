import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

import { expect, test } from './desktop-app';
import {
  CREATE,
  NAME,
  PASSWORD,
  PASSWORD_CREATE,
  PASSWORD_ENTER,
  PASSWORD_REPEAT,
  PASSWORD_WRONG,
} from './labels';

const CHURCH = 'Iglesia de Prueba';
const SECRET = 'una contraseña larga';

test('protects the data with a password when there is no safe keychain', async ({
  launch,
  userData,
}) => {
  const first = await launch({ keychain: 'weak' });
  // With the keyboard only: the first field has the focus.
  await expect(first.page.getByLabel(PASSWORD)).toBeFocused();
  await first.page.keyboard.type(SECRET);
  await first.page.keyboard.press('Enter');
  await expect(first.page.getByLabel(PASSWORD_REPEAT)).toBeFocused();
  await first.page.keyboard.type(SECRET);
  await first.page.getByRole('button', { name: PASSWORD_CREATE }).click();
  await first.page.getByRole('textbox', { name: NAME }).fill(CHURCH);
  await first.page.getByRole('button', { name: CREATE }).click();
  await expect(first.page.getByRole('heading', { name: CHURCH })).toBeVisible();
  await first.app.close();

  // The key is not saved, and neither is anything readable.
  expect(await readdir(userData)).not.toContain('database-key.bin');
  const entries = await readdir(userData, { recursive: true, withFileTypes: true });
  for (const entry of entries.filter((item) => item.isFile())) {
    const content = await readFile(path.join(entry.parentPath, entry.name));
    expect([entry.name, content.includes(CHURCH), content.includes(SECRET)]).toEqual([
      entry.name,
      false,
      false,
    ]);
  }

  const second = await launch({ keychain: 'weak' });
  await expect(second.page.getByLabel(PASSWORD)).toBeFocused();
  await expect(second.page.getByLabel(PASSWORD_REPEAT)).toBeHidden();
  for (const attempt of ['wrong 1', 'wrong 2']) {
    await second.page.getByLabel(PASSWORD).fill(attempt);
    await expect(second.page.getByText(PASSWORD_WRONG)).toBeHidden();
    await second.page.keyboard.press('Enter');
    await expect(second.page.getByText(PASSWORD_WRONG)).toBeVisible();
  }
  await second.page.getByLabel(PASSWORD).fill(SECRET);
  await second.page.getByRole('button', { name: PASSWORD_ENTER }).click();
  await expect(second.page.getByRole('heading', { name: CHURCH })).toBeVisible();
});
