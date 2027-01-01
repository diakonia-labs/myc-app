import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { getDatabaseKey } from './database-key';

const KEY = 'ab'.repeat(32);
const wrap = (text: string) => Buffer.from(`wrapped:${Buffer.from(text).toString('base64')}`);
const storage = {
  encryptStringAsync: jest.fn(async (text: string) => wrap(text)),
  decryptStringAsync: jest.fn(async (data: Buffer) => {
    const [prefix, text = ''] = data.toString().split(':');
    if (prefix !== 'wrapped') throw new Error('Could not decrypt.');
    return { result: Buffer.from(text, 'base64').toString(), shouldReEncrypt: false };
  }),
};

let folder: string;
let file: string;
beforeEach(async () => {
  jest.clearAllMocks();
  folder = await mkdtemp(path.join(tmpdir(), 'myc-key-'));
  file = path.join(folder, 'database-key.bin');
});
afterEach(() => rm(folder, { recursive: true, force: true }));

it('creates a random 256-bit key and returns the same one from then on', async () => {
  const first = await getDatabaseKey(file, storage, true);
  const second = await getDatabaseKey(file, storage, false);

  expect(first).toEqual({ key: expect.stringMatching(/^[0-9a-f]{64}$/) });
  expect(second).toEqual(first);
  expect(await getDatabaseKey(`${file}-other`, storage, true)).not.toEqual(first);
});

it('saves the key only encrypted', async () => {
  const result = await getDatabaseKey(file, storage, true);

  expect(await readdir(folder)).toEqual(['database-key.bin']);
  expect(await readFile(file, 'utf8')).not.toContain((result as { key: string }).key);
});

it('creates no key if there is already a database', async () => {
  expect(await getDatabaseKey(file, storage, false)).toEqual({ problem: 'missing' });
  expect(await readdir(folder)).toEqual([]);
});

it('returns no key if it could not be saved', async () => {
  storage.encryptStringAsync.mockRejectedValueOnce(new Error('No keychain.'));

  await expect(getDatabaseKey(file, storage, true)).rejects.toThrow('No keychain.');
  expect(await readdir(folder)).toEqual([]);
});

it.each([
  ['cannot be decrypted', Buffer.from('damaged')],
  ['is not a key', wrap(`${KEY}'`)],
  ['is empty', Buffer.alloc(0)],
])('keeps the saved key if it %s, even when asked to create one', async (_, content) => {
  await writeFile(file, content);

  expect(await getDatabaseKey(file, storage, true)).toEqual({ problem: 'invalid' });
  expect(await readFile(file)).toEqual(content);
});

it('encrypts the key again when the keychain asks for it', async () => {
  await writeFile(file, 'old');
  storage.decryptStringAsync.mockResolvedValueOnce({ result: KEY, shouldReEncrypt: true });

  expect(await getDatabaseKey(file, storage, false)).toEqual({ key: KEY });
  expect(await readFile(file)).toEqual(wrap(KEY));
});
