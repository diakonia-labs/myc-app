import { randomBytes } from 'node:crypto';
import { open, readFile, rename } from 'node:fs/promises';
import path from 'node:path';

import type { SafeStorage } from 'electron';

import type { DatabaseKeyRequest, DatabaseKeyResult } from '../src/db/desktop-bridge';
import { deriveKey, newPasswordSettings, parsePasswordSettings } from './password-key';

const KEY_BYTES = 32;
const KEY_FORMAT = /^[0-9a-f]{64}$/;

type KeyStorage = Pick<SafeStorage, 'encryptStringAsync' | 'decryptStringAsync'>;

export type KeyOptions = {
  /** Folder with the data of the app. */
  folder: string;
  storage: KeyStorage;
  /** Whether the system has nowhere safe to keep the key. See keychain.ts. */
  isKeychainWeak: () => Promise<boolean>;
};

/**
 * The key of the database. It is saved encrypted with the keychain of the
 * system or, if that is not safe, derived from a password and never saved. The
 * choice is made once, when the database is created.
 *
 * A saved key is never replaced by another one, even if it can't be read: the
 * keychain could be locked just this time.
 */
export async function getDatabaseKey(
  { folder, storage, isKeychainWeak }: KeyOptions,
  { create, password }: DatabaseKeyRequest,
): Promise<DatabaseKeyResult> {
  const keyFile = path.join(folder, 'database-key.bin');
  const passwordFile = path.join(folder, 'database-password.json');

  try {
    const saved = await read(keyFile);
    if (saved) return await unwrapKey(keyFile, saved, storage);

    if (!create) {
      const settings = await read(passwordFile);
      if (!settings) return { problem: 'missing' };
      if (!password) return { passwordNeeded: 'enter' };
      return { key: await deriveKey(password, parsePasswordSettings(settings.toString())) };
    }
  } catch {
    return { problem: 'invalid' };
  }

  if (await isKeychainWeak()) {
    // Without a database, the password is chosen again even if the app closed
    // halfway: it asks for it twice, so a typing mistake can't become the password.
    if (!password) return { passwordNeeded: 'create' };
    const settings = newPasswordSettings();
    await save(passwordFile, JSON.stringify(settings));
    return { key: await deriveKey(password, settings) };
  }
  const key = randomBytes(KEY_BYTES).toString('hex');
  await save(keyFile, await storage.encryptStringAsync(key));
  return { key };
}

async function unwrapKey(
  file: string,
  saved: Buffer,
  storage: KeyStorage,
): Promise<DatabaseKeyResult> {
  const { result: key, shouldReEncrypt } = await storage.decryptStringAsync(saved);
  if (!KEY_FORMAT.test(key)) return { problem: 'invalid' };
  if (shouldReEncrypt) {
    // The saved one still works, so it can wait for the next time.
    await storage
      .encryptStringAsync(key)
      .then((content) => save(file, content))
      .catch(() => undefined);
  }
  return { key };
}

async function read(file: string): Promise<Buffer | null> {
  try {
    return await readFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

/** Writes the whole file or nothing, so that a power cut can't damage it. */
async function save(file: string, content: Buffer | string): Promise<void> {
  const temporary = `${file}.tmp`;
  const handle = await open(temporary, 'w', 0o600);
  try {
    await handle.writeFile(content);
    await handle.sync();
  } finally {
    await handle.close();
  }
  await rename(temporary, file);
}
