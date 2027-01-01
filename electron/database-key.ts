import { randomBytes } from 'node:crypto';
import { open, readFile, rename } from 'node:fs/promises';

import type { SafeStorage } from 'electron';

import type { DatabaseKeyResult } from '../src/db/desktop-bridge';

const KEY_BYTES = 32;
const KEY_FORMAT = /^[0-9a-f]{64}$/;

type KeyStorage = Pick<SafeStorage, 'encryptStringAsync' | 'decryptStringAsync'>;

/**
 * Reads the key of the database from `file`, where it is encrypted with the
 * keychain of the system. A saved key is never replaced by another one, even if
 * it can't be read: the keychain could be locked just this time.
 */
export async function getDatabaseKey(
  file: string,
  storage: KeyStorage,
  create: boolean,
): Promise<DatabaseKeyResult> {
  let saved: Buffer;
  try {
    saved = await readFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') return { problem: 'invalid' };
    if (!create) return { problem: 'missing' };
    const key = randomBytes(KEY_BYTES).toString('hex');
    await save(file, await storage.encryptStringAsync(key));
    return { key };
  }

  try {
    const { result: key, shouldReEncrypt } = await storage.decryptStringAsync(saved);
    if (!KEY_FORMAT.test(key)) return { problem: 'invalid' };
    if (shouldReEncrypt) {
      // The saved one still works, so it can wait for the next time.
      await save(file, await storage.encryptStringAsync(key)).catch(() => undefined);
    }
    return { key };
  } catch {
    return { problem: 'invalid' };
  }
}

/** Writes the whole file or nothing, so that a power cut can't damage the key. */
async function save(file: string, content: Buffer): Promise<void> {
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
