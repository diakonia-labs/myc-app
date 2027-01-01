import { PowerSyncDatabase, WASQLiteVFS } from '@powersync/web';

import { DatabaseKeyError, PasswordNeededError } from '@/db/database-key-error';
import { initDatabase } from '@/db/init-database';
import type { OpenDatabase } from '@/db/open-database-type';
import { AppSchema } from '@/db/schema';

const DB_FILENAME = 'myc.db';
// Metro can't bundle web workers: `pnpm web:assets` copies this one to public/.
const WORKER = '/@powersync/worker.js';

/** Opens the encrypted database of this computer, or creates it the first time. */
export const openDatabase: OpenDatabase = async (password) => {
  // Otherwise Chromium may delete the data when the disk is almost full.
  void navigator.storage.persist();

  const key = await getKey(password);
  // In local-only mode, connect() is never called: nothing leaves the device.
  const opening = initDatabase(
    new PowerSyncDatabase({
      schema: AppSchema,
      database: {
        dbFilename: DB_FILENAME,
        vfs: WASQLiteVFS.OPFSCoopSyncVFS,
        worker: WORKER,
        // As a raw key, the cipher uses it as is, instead of as a password.
        encryptionKey: key && `raw:${key}`,
      },
      sync: { worker: WORKER },
    }),
  );
  return opening.catch((error: unknown) => {
    // The key came from the password, so it is the password that is wrong.
    if (password !== undefined && error instanceof DatabaseKeyError) {
      throw new PasswordNeededError('enter');
    }
    throw error;
  });
};

async function getKey(password?: string): Promise<string | undefined> {
  if (!window.mycDesktop) {
    // `pnpm web` in a browser, which has nowhere safe to keep a key.
    if (__DEV__) return undefined;
    throw new Error('The app can only store data in its desktop version.');
  }
  const create = !(await databaseExists());
  const result = await window.mycDesktop.getDatabaseKey({ create, password });
  if ('problem' in result) throw new DatabaseKeyError(result.problem);
  if ('passwordNeeded' in result) throw new PasswordNeededError(result.passwordNeeded);
  return result.key;
}

async function databaseExists(): Promise<boolean> {
  const folder = await navigator.storage.getDirectory();
  try {
    const handle = await folder.getFileHandle(DB_FILENAME);
    // It is empty if the app closed just before creating the database.
    return (await handle.getFile()).size > 0;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') return false;
    throw error;
  }
}
