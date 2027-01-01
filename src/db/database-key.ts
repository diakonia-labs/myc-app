import { getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { DatabaseKeyError } from '@/db/database-key-error';

const KEY_NAME = 'myc_db_key';
const KEY_BYTES = 32;
const KEY_FORMAT = /^[0-9a-f]{64}$/;

// Never leaves the device, not even in a backup.
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

/**
 * The key of this device's database, in hexadecimal. It is created the first
 * time, but never when there is already a database: a new key couldn't open it.
 */
export async function getDatabaseKey(databaseExists: () => boolean): Promise<string> {
  let stored: string | null;
  try {
    stored = await SecureStore.getItemAsync(KEY_NAME, OPTIONS);
  } catch (cause) {
    throw new DatabaseKeyError('invalid', { cause });
  }

  if (stored !== null) {
    if (!KEY_FORMAT.test(stored)) throw new DatabaseKeyError('invalid');
    return stored;
  }
  if (databaseExists()) throw new DatabaseKeyError('missing');

  const bytes = await getRandomBytesAsync(KEY_BYTES);
  const key = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  // Saved before the database is created, so there is never one without its key.
  await SecureStore.setItemAsync(KEY_NAME, key, OPTIONS);
  return key;
}
