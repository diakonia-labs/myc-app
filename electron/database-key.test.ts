import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { DatabaseKeyRequest } from '../src/db/desktop-bridge';
import { getDatabaseKey, type KeyOptions } from './database-key';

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
function getKey(request: DatabaseKeyRequest, options?: Partial<KeyOptions>) {
  return getDatabaseKey(
    { folder, storage, isKeychainWeak: async () => false, ...options },
    request,
  );
}
afterEach(() => rm(folder, { recursive: true, force: true }));

it('creates a random 256-bit key and returns the same one from then on', async () => {
  const first = await getKey({ create: true });
  const second = await getKey({ create: false });

  expect(first).toEqual({ key: expect.stringMatching(/^[0-9a-f]{64}$/) });
  expect(second).toEqual(first);
  expect(
    await getKey({ create: true }, { folder: await mkdtemp(path.join(folder, 'other-')) }),
  ).not.toEqual(first);
});

it('saves the key only encrypted', async () => {
  const result = await getKey({ create: true });

  expect(await readdir(folder)).toEqual(['database-key.bin']);
  expect(await readFile(file, 'utf8')).not.toContain((result as { key: string }).key);
});

it('creates no key if there is already a database', async () => {
  expect(await getKey({ create: false })).toEqual({ problem: 'missing' });
  expect(await readdir(folder)).toEqual([]);
});

it('returns no key if it could not be saved', async () => {
  storage.encryptStringAsync.mockRejectedValueOnce(new Error('No keychain.'));

  await expect(getKey({ create: true })).rejects.toThrow('No keychain.');
  expect(await readdir(folder)).toEqual([]);
});

it.each([
  ['cannot be decrypted', Buffer.from('damaged')],
  ['is not a key', wrap(`${KEY}'`)],
  ['is empty', Buffer.alloc(0)],
])('keeps the saved key if it %s, even when asked to create one', async (_, content) => {
  await writeFile(file, content);

  expect(await getKey({ create: true })).toEqual({ problem: 'invalid' });
  expect(await readFile(file)).toEqual(content);
});

it('encrypts the key again when the keychain asks for it', async () => {
  await writeFile(file, 'old');
  storage.decryptStringAsync.mockResolvedValueOnce({ result: KEY, shouldReEncrypt: true });

  expect(await getKey({ create: false })).toEqual({ key: KEY });
  expect(await readFile(file)).toEqual(wrap(KEY));
});

describe('without a safe keychain', () => {
  const PASSWORD = 'una contraseña larga';
  const weak = { isKeychainWeak: async () => true };
  const settingsFile = () => path.join(folder, 'database-password.json');

  it('asks to choose a password and saves nothing until then', async () => {
    expect(await getKey({ create: true }, weak)).toEqual({ passwordNeeded: 'create' });
    expect(await readdir(folder)).toEqual([]);
  });

  it('gives the same key for the same password, and never saves either', async () => {
    const created = await getKey({ create: true, password: PASSWORD }, weak);
    expect(created).toEqual({ key: expect.stringMatching(/^[0-9a-f]{64}$/) });

    expect(await getKey({ create: false }, weak)).toEqual({ passwordNeeded: 'enter' });
    expect(await getKey({ create: false, password: PASSWORD }, weak)).toEqual(created);
    expect(await getKey({ create: false, password: `${PASSWORD}.` }, weak)).not.toEqual(created);

    expect(await readdir(folder)).toEqual(['database-password.json']);
    const saved = await readFile(settingsFile(), 'utf8');
    expect(saved).not.toContain((created as { key: string }).key);
    expect(saved).not.toContain(PASSWORD);
    expect(storage.encryptStringAsync).not.toHaveBeenCalled();
  });

  it('accepts accents typed in a different way', async () => {
    const created = await getKey({ create: true, password: PASSWORD.normalize('NFC') }, weak);

    expect(await getKey({ create: false, password: PASSWORD.normalize('NFD') }, weak)).toEqual(
      created,
    );
  });

  it('chooses the password again if the database was never created', async () => {
    const abandoned = await getKey({ create: true, password: PASSWORD }, weak);

    expect(await getKey({ create: true }, weak)).toEqual({ passwordNeeded: 'create' });
    expect(await getKey({ create: true, password: PASSWORD }, weak)).not.toEqual(abandoned);
  });

  it('keeps asking for the password if a keychain is installed later', async () => {
    await getKey({ create: true, password: PASSWORD }, weak);

    expect(await getKey({ create: false })).toEqual({ passwordNeeded: 'enter' });
  });

  it.each(['', '{}', '{"algorithm":"argon2id13","opslimit":3,"memlimit":67108864,"salt":"AA=="}'])(
    'does not replace damaged settings: %s',
    async (content) => {
      await writeFile(settingsFile(), content);

      expect(await getKey({ create: false, password: PASSWORD }, weak)).toEqual({
        problem: 'invalid',
      });
      expect(await readFile(settingsFile(), 'utf8')).toBe(content);
    },
  );
});
