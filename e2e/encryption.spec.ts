import { readdir, readFile, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';

import { expect, test, type DesktopApp } from './desktop-app';
import { CREATE, KEY_ERROR, KEY_INVALID, KEY_MISSING, KEY_RETRY, NAME } from './labels';

const CHURCH = 'Iglesia de Prueba';

async function createChurch({ page }: DesktopApp) {
  await page.getByRole('textbox', { name: NAME }).fill(CHURCH);
  await page.getByRole('button', { name: CREATE }).click();
  await expect(page.getByRole('heading', { name: CHURCH })).toBeVisible();
}

/** Every file in a folder and its subfolders. */
async function filesIn(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
}

test('leaves nothing readable on the disk', async ({ launch, userData }) => {
  const opened = await launch();
  await createChurch(opened);
  await opened.app.close();

  const files = await filesIn(userData);
  const contents = await Promise.all(files.map((file) => readFile(file)));
  expect(files.filter((_, i) => contents[i]?.includes(CHURCH))).toEqual([]);

  // Chromium keeps the files of the page, and so the database, in this folder.
  const stored = await filesIn(path.join(userData, 'File System'));
  const sizes = await Promise.all(stored.map(async (file) => (await stat(file)).size));
  expect(Math.max(...sizes)).toBeGreaterThan(4096);
  const databases = files.filter((_, i) => contents[i]?.includes('SQLite format 3'));
  expect(databases.filter((file) => stored.includes(file))).toEqual([]);
});

test('explains a key problem and keeps the data until the key is back', async ({
  launch,
  userData,
}) => {
  const key = path.join(userData, 'database-key.bin');
  const first = await launch();
  await createChurch(first);
  await first.app.close();

  // Without the key. It must not create another one.
  await rename(key, `${key}.good`);
  const second = await launch();
  await expect(second.page.getByRole('heading', { name: KEY_ERROR })).toBeVisible();
  await expect(second.page.getByText(KEY_MISSING)).toBeVisible();
  await second.page.getByRole('button', { name: KEY_RETRY }).click();
  await expect(second.page.getByText(KEY_MISSING)).toBeVisible();
  await expect(readFile(key)).rejects.toThrow('ENOENT');

  // With the key of another database.
  await second.app.evaluate(async ({ safeStorage }, file) => {
    const { writeFile } = process.getBuiltinModule('node:fs/promises');
    await writeFile(file, await safeStorage.encryptStringAsync('0'.repeat(64)));
  }, key);
  await second.page.getByRole('button', { name: KEY_RETRY }).click();
  await expect(second.page.getByText(KEY_INVALID)).toBeVisible();

  // With the right one again, without closing the app.
  await rm(key);
  await rename(`${key}.good`, key);
  await second.page.getByRole('button', { name: KEY_RETRY }).click();
  await expect(second.page.getByRole('heading', { name: CHURCH })).toBeVisible();
});
